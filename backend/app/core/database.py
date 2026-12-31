from __future__ import annotations
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

# Add naming convention for Alembic to be able to alter constraints in SQLite
convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s"
}

# SQLite needs check_same_thread=False for async usage
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args["check_same_thread"] = False

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    connect_args=connect_args,
)

async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""
    pass


async def get_db():
    """FastAPI dependency – yields an async database session."""
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception as e:
            import logging
            logging.getLogger("goalforge").exception("Exception in get_db: %s", e)
            await session.rollback()
            raise


async def create_tables():
    """Create all tables on startup (dev convenience). Retries up to 5 times for Docker cold starts."""
    import asyncio
    for attempt in range(1, 6):
        try:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
                # Ensure SQLite column migrations for existing tables
                if settings.DATABASE_URL.startswith("sqlite"):
                    try:
                        from sqlalchemy import text
                        res_u = await conn.execute(text("PRAGMA table_info(users)"))
                        u_cols = [r[1] for r in res_u.fetchall()]
                        if "organization_id" not in u_cols:
                            await conn.execute(text("ALTER TABLE users ADD COLUMN organization_id INTEGER"))

                        res_t = await conn.execute(text("PRAGMA table_info(targets)"))
                        t_cols = [r[1] for r in res_t.fetchall()]
                        if "strategic_objective_id" not in t_cols:
                            await conn.execute(text("ALTER TABLE targets ADD COLUMN strategic_objective_id INTEGER"))
                        if "organization_id" not in t_cols:
                            await conn.execute(text("ALTER TABLE targets ADD COLUMN organization_id INTEGER"))
                    except Exception:
                        pass

            # Seed default Organization if not present
            try:
                from sqlalchemy import select
                from app.models.organization import Organization
                async with async_session() as session:
                    res = await session.execute(select(Organization).limit(1))
                    if not res.scalar_one_or_none():
                        default_org = Organization(
                            id=1,
                            name="Default Organization",
                            slug="default",
                            plan="enterprise",
                            is_active=True,
                        )
                        session.add(default_org)
                        await session.commit()
            except Exception as seed_err:
                # Non-fatal if table doesn't exist yet or already seeded concurrently
                pass

            return
        except Exception as e:
            import logging
            logger = logging.getLogger("goalforge")
            if attempt == 5:
                logger.error("Failed to connect to database after 5 attempts: %s", e)
                raise
            wait = attempt * 2
            logger.warning("Database connection attempt %d/5 failed (%s). Retrying in %ds...", attempt, e, wait)
            await asyncio.sleep(wait)
