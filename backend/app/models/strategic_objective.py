from __future__ import annotations
from datetime import datetime
from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.mixins import AuditMixin


class StrategicObjective(AuditMixin, Base):
    """
    Top-level organizational strategic objective (OKR) that anchors
    Department Targets -> Tasks -> Employee Goals.
    """
    __tablename__ = "strategic_objectives"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    cycle_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("cycles.id", ondelete="SET NULL"), nullable=True)
    owner_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    organization_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("organizations.id", ondelete="SET NULL"), nullable=True)
    pillar: Mapped[str | None] = mapped_column(String(100), nullable=True)  # e.g., "Revenue Growth", "Operational Excellence", "Innovation"
    progress: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    target_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    current_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    unit: Mapped[str | None] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="active")  # "draft", "active", "completed", "archived"
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    cycle = relationship("Cycle", backref="strategic_objectives")
    owner = relationship("User", foreign_keys=[owner_id])
    targets = relationship("Target", back_populates="strategic_objective", lazy="selectin")

    def __repr__(self) -> str:
        return f"<StrategicObjective {self.id} '{self.title}' [{self.status}] progress={self.progress}%>"
