"""Add organizations, strategic_objectives, and linkage columns.

Revision ID: a1b2c3d4e5f6
Revises: 87c39b55fa28
Create Date: 2026-12-31
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "87c39b55fa28"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _table_exists(inspector: sa.Inspector, table_name: str) -> bool:
    return table_name in inspector.get_table_names()


def _column_exists(inspector: sa.Inspector, table_name: str, column_name: str) -> bool:
    if not _table_exists(inspector, table_name):
        return False
    return any(col["name"] == column_name for col in inspector.get_columns(table_name))


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not _table_exists(inspector, "organizations"):
        op.create_table(
            "organizations",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("name", sa.String(length=255), nullable=False),
            sa.Column("slug", sa.String(length=100), nullable=False),
            sa.Column("domain", sa.String(length=255), nullable=True),
            sa.Column("plan", sa.String(length=50), nullable=False, server_default="enterprise"),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column("created_by", sa.Integer(), nullable=True),
            sa.Column("updated_by", sa.Integer(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_organizations_slug", "organizations", ["slug"], unique=True)

    if not _table_exists(inspector, "strategic_objectives"):
        op.create_table(
            "strategic_objectives",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("title", sa.String(length=255), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("cycle_id", sa.Integer(), sa.ForeignKey("cycles.id", ondelete="SET NULL"), nullable=True),
            sa.Column("owner_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
            sa.Column("organization_id", sa.Integer(), sa.ForeignKey("organizations.id", ondelete="SET NULL"), nullable=True),
            sa.Column("pillar", sa.String(length=100), nullable=True),
            sa.Column("progress", sa.Float(), nullable=False, server_default="0"),
            sa.Column("target_value", sa.Float(), nullable=True),
            sa.Column("current_value", sa.Float(), nullable=True),
            sa.Column("unit", sa.String(length=50), nullable=True),
            sa.Column("status", sa.String(length=20), nullable=False, server_default="active"),
            sa.Column("created_by", sa.Integer(), nullable=True),
            sa.Column("updated_by", sa.Integer(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )

    inspector = sa.inspect(bind)
    if _table_exists(inspector, "users") and not _column_exists(inspector, "users", "organization_id"):
        with op.batch_alter_table("users") as batch_op:
            batch_op.add_column(sa.Column("organization_id", sa.Integer(), nullable=True))

    if _table_exists(inspector, "targets"):
        with op.batch_alter_table("targets") as batch_op:
            if not _column_exists(inspector, "targets", "strategic_objective_id"):
                batch_op.add_column(sa.Column("strategic_objective_id", sa.Integer(), nullable=True))
            if not _column_exists(inspector, "targets", "organization_id"):
                batch_op.add_column(sa.Column("organization_id", sa.Integer(), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if _table_exists(inspector, "targets"):
        with op.batch_alter_table("targets") as batch_op:
            if _column_exists(inspector, "targets", "organization_id"):
                batch_op.drop_column("organization_id")
            if _column_exists(inspector, "targets", "strategic_objective_id"):
                batch_op.drop_column("strategic_objective_id")

    if _table_exists(inspector, "users") and _column_exists(inspector, "users", "organization_id"):
        with op.batch_alter_table("users") as batch_op:
            batch_op.drop_column("organization_id")

    if _table_exists(inspector, "strategic_objectives"):
        op.drop_table("strategic_objectives")

    if _table_exists(inspector, "organizations"):
        op.drop_index("ix_organizations_slug", table_name="organizations")
        op.drop_table("organizations")
