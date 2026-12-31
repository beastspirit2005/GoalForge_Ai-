from __future__ import annotations
"""Goal Cycle Management Routes — quarterly cycle lifecycle and live rollups."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user, require_write_role
from app.core.database import get_db
from app.models.cycle import Cycle
from app.models.goal import Goal
from app.models.user import User

router = APIRouter(prefix="/cycles", tags=["Goal Cycles"])


class CycleCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=50)
    description: str | None = Field(default=None, max_length=500)
    start_date: datetime
    end_date: datetime
    activate: bool = False


class CycleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=50)
    description: str | None = Field(default=None, max_length=500)
    start_date: datetime | None = None
    end_date: datetime | None = None


def _as_naive_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _serialize_cycle(cycle: Cycle, goals: list[Goal]) -> dict:
    start_n = _as_naive_utc(cycle.start_date)
    end_n = _as_naive_utc(cycle.end_date)

    in_cycle = []
    if start_n and end_n:
        for g in goals:
            dl = _as_naive_utc(g.deadline)
            if dl and start_n <= dl <= end_n:
                in_cycle.append(g)

    avg_progress = (
        round(sum(float(g.progress or 0.0) for g in in_cycle) / len(in_cycle), 1)
        if in_cycle
        else 0.0
    )

    return {
        "id": cycle.id,
        "name": cycle.name,
        "description": cycle.description,
        "start_date": cycle.start_date.isoformat() if cycle.start_date else None,
        "end_date": cycle.end_date.isoformat() if cycle.end_date else None,
        "status": cycle.status,
        "is_active": bool(cycle.is_active),
        "goals_count": len(in_cycle),
        "avg_progress": avg_progress,
        "created_at": cycle.created_at.isoformat() if cycle.created_at else None,
    }


@router.get("")
async def list_cycles(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all goal cycles with live goal counts and average completion."""
    cycles_res = await db.execute(select(Cycle).order_by(Cycle.start_date.desc()))
    cycles = list(cycles_res.scalars().all())
    goals_res = await db.execute(select(Goal))
    goals = list(goals_res.scalars().all())
    return [_serialize_cycle(c, goals) for c in cycles]


@router.get("/active")
async def get_active_cycle(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the currently active cycle, or null if none is active."""
    res = await db.execute(
        select(Cycle)
        .where(Cycle.is_active == True)  # noqa: E712
        .order_by(Cycle.start_date.desc())
        .limit(1)
    )
    cycle = res.scalar_one_or_none()
    if not cycle:
        return None
    goals_res = await db.execute(select(Goal))
    goals = list(goals_res.scalars().all())
    return _serialize_cycle(cycle, goals)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_cycle(
    data: CycleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin")),
):
    """Create a new quarterly goal cycle."""
    if _as_naive_utc(data.end_date) <= _as_naive_utc(data.start_date):
        raise HTTPException(status_code=400, detail="end_date must be after start_date")

    if data.activate:
        await db.execute(
            update(Cycle)
            .where(Cycle.is_active == True)  # noqa: E712
            .values(is_active=False, status="closed")
        )

    cycle = Cycle(
        name=data.name.strip(),
        description=data.description,
        start_date=data.start_date,
        end_date=data.end_date,
        status="active" if data.activate else "draft",
        is_active=data.activate,
    )
    db.add(cycle)
    await db.flush()
    await db.refresh(cycle)

    goals_res = await db.execute(select(Goal))
    return _serialize_cycle(cycle, list(goals_res.scalars().all()))


@router.put("/{cycle_id}")
async def update_cycle(
    cycle_id: int,
    data: CycleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin")),
):
    """Update metadata or dates for a cycle."""
    res = await db.execute(select(Cycle).where(Cycle.id == cycle_id))
    cycle = res.scalar_one_or_none()
    if not cycle:
        raise HTTPException(status_code=404, detail="Cycle not found")

    if data.name is not None:
        cycle.name = data.name.strip()
    if data.description is not None:
        cycle.description = data.description
    if data.start_date is not None:
        cycle.start_date = data.start_date
    if data.end_date is not None:
        cycle.end_date = data.end_date

    if _as_naive_utc(cycle.end_date) <= _as_naive_utc(cycle.start_date):
        raise HTTPException(status_code=400, detail="end_date must be after start_date")

    await db.flush()
    await db.refresh(cycle)
    goals_res = await db.execute(select(Goal))
    return _serialize_cycle(cycle, list(goals_res.scalars().all()))


@router.post("/{cycle_id}/activate")
async def activate_cycle(
    cycle_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin")),
):
    """Activate one cycle and close any previously active cycle."""
    res = await db.execute(select(Cycle).where(Cycle.id == cycle_id))
    cycle = res.scalar_one_or_none()
    if not cycle:
        raise HTTPException(status_code=404, detail="Cycle not found")

    await db.execute(
        update(Cycle)
        .where(Cycle.id != cycle_id, Cycle.is_active == True)  # noqa: E712
        .values(is_active=False, status="closed")
    )
    cycle.is_active = True
    cycle.status = "active"
    await db.flush()
    await db.refresh(cycle)

    goals_res = await db.execute(select(Goal))
    return _serialize_cycle(cycle, list(goals_res.scalars().all()))


@router.post("/{cycle_id}/close")
async def close_cycle(
    cycle_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin")),
):
    """Close an active or draft cycle."""
    res = await db.execute(select(Cycle).where(Cycle.id == cycle_id))
    cycle = res.scalar_one_or_none()
    if not cycle:
        raise HTTPException(status_code=404, detail="Cycle not found")

    cycle.is_active = False
    cycle.status = "closed"
    await db.flush()
    await db.refresh(cycle)

    goals_res = await db.execute(select(Goal))
    return _serialize_cycle(cycle, list(goals_res.scalars().all()))
