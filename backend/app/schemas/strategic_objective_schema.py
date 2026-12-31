from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class StrategicObjectiveBase(BaseModel):
    title: str
    description: str | None = None
    cycle_id: int | None = None
    owner_id: int | None = None
    pillar: str | None = None
    target_value: float | None = None
    current_value: float | None = None
    unit: str | None = None
    status: str = "active"


class StrategicObjectiveCreate(StrategicObjectiveBase):
    pass


class StrategicObjectiveUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    cycle_id: int | None = None
    owner_id: int | None = None
    pillar: str | None = None
    progress: float | None = None
    target_value: float | None = None
    current_value: float | None = None
    unit: str | None = None
    status: str | None = None


class StrategicObjectiveResponse(StrategicObjectiveBase):
    id: int
    progress: float
    targets_count: int = 0
    created_at: str | None = None
    updated_at: str | None = None

    model_config = ConfigDict(from_attributes=True)


class AlignmentNode(BaseModel):
    id: int
    title: str
    type: str  # "objective", "target", "task", "goal"
    progress: float
    status: str
    owner: str | None = None
    children: list[AlignmentNode] = []
