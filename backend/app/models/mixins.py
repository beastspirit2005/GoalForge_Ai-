from sqlalchemy import Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, declared_attr


class AuditMixin:
    """
    Mixin to add created_by and updated_by columns to models for audit tracking.
    Uses use_alter=True so tables referencing users (e.g. organizations) avoid
    unresolvable circular FK drop-order warnings.
    """

    @declared_attr
    def created_by(cls) -> Mapped[int | None]:
        return mapped_column(
            Integer,
            ForeignKey("users.id", use_alter=True, name=f"fk_{cls.__tablename__}_created_by"),
            nullable=True,
        )

    @declared_attr
    def updated_by(cls) -> Mapped[int | None]:
        return mapped_column(
            Integer,
            ForeignKey("users.id", use_alter=True, name=f"fk_{cls.__tablename__}_updated_by"),
            nullable=True,
        )
