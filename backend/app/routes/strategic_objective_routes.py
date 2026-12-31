from __future__ import annotations
"""Strategic Objectives (OKR Alignment) Routes — anchors corporate goals to tasks."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.auth import get_current_user, require_role, require_write_role
from app.core.database import get_db
from app.models.user import User
from app.models.target import Target, Task
from app.models.goal import Goal
from app.models.strategic_objective import StrategicObjective
from app.schemas.strategic_objective_schema import (
    StrategicObjectiveCreate,
    StrategicObjectiveUpdate,
    StrategicObjectiveResponse,
    AlignmentNode,
)

router = APIRouter(prefix="/strategic-objectives", tags=["Strategic Objectives"])


def serialize_objective(obj: StrategicObjective) -> dict:
    targets = getattr(obj, "targets", []) or []
    # If targets exist, rollup progress is average of target progress
    if targets:
        avg_progress = sum(t.progress for t in targets) / len(targets)
    else:
        avg_progress = obj.progress

    return {
        "id": obj.id,
        "title": obj.title,
        "description": obj.description,
        "cycle_id": obj.cycle_id,
        "owner_id": obj.owner_id,
        "pillar": obj.pillar,
        "progress": round(avg_progress, 1),
        "target_value": obj.target_value,
        "current_value": obj.current_value,
        "unit": obj.unit,
        "status": obj.status,
        "targets_count": len(targets),
        "created_at": str(obj.created_at) if obj.created_at else None,
        "updated_at": str(obj.updated_at) if obj.updated_at else None,
    }


@router.get("", response_model=list[StrategicObjectiveResponse])
async def list_strategic_objectives(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all corporate strategic objectives with aggregated progress and target counts."""
    result = await db.execute(
        select(StrategicObjective)
        .options(selectinload(StrategicObjective.targets))
        .order_by(StrategicObjective.created_at.desc())
    )
    objectives = result.scalars().all()
    return [serialize_objective(obj) for obj in objectives]


@router.post("", response_model=StrategicObjectiveResponse, status_code=status.HTTP_201_CREATED)
async def create_strategic_objective(
    data: StrategicObjectiveCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin", "manager")),
):
    """Create a new top-level corporate strategic objective."""
    obj = StrategicObjective(
        title=data.title,
        description=data.description,
        cycle_id=data.cycle_id,
        owner_id=data.owner_id or current_user.id,
        pillar=data.pillar,
        target_value=data.target_value,
        current_value=data.current_value or 0.0,
        unit=data.unit,
        status=data.status,
    )
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return serialize_objective(obj)


@router.get("/{objective_id}", response_model=StrategicObjectiveResponse)
async def get_strategic_objective(
    objective_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get single strategic objective details."""
    result = await db.execute(
        select(StrategicObjective)
        .options(selectinload(StrategicObjective.targets))
        .where(StrategicObjective.id == objective_id)
    )
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(status_code=404, detail="Strategic objective not found")
    return serialize_objective(obj)


@router.put("/{objective_id}", response_model=StrategicObjectiveResponse)
async def update_strategic_objective(
    objective_id: int,
    data: StrategicObjectiveUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin", "manager")),
):
    """Update a strategic objective."""
    result = await db.execute(
        select(StrategicObjective)
        .options(selectinload(StrategicObjective.targets))
        .where(StrategicObjective.id == objective_id)
    )
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(status_code=404, detail="Strategic objective not found")

    if data.title is not None: obj.title = data.title
    if data.description is not None: obj.description = data.description
    if data.cycle_id is not None: obj.cycle_id = data.cycle_id
    if data.owner_id is not None: obj.owner_id = data.owner_id
    if data.pillar is not None: obj.pillar = data.pillar
    if data.progress is not None: obj.progress = data.progress
    if data.target_value is not None: obj.target_value = data.target_value
    if data.current_value is not None: obj.current_value = data.current_value
    if data.unit is not None: obj.unit = data.unit
    if data.status is not None: obj.status = data.status

    await db.flush()
    await db.refresh(obj)
    return serialize_objective(obj)


@router.delete("/{objective_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_strategic_objective(
    objective_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin")),
):
    """Delete a strategic objective and unlink child targets."""
    result = await db.execute(
        select(StrategicObjective)
        .options(selectinload(StrategicObjective.targets))
        .where(StrategicObjective.id == objective_id)
    )
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(status_code=404, detail="Strategic objective not found")

    # Unlink targets
    for target in obj.targets:
        target.strategic_objective_id = None

    await db.delete(obj)
    await db.flush()
    return None


@router.post("/{objective_id}/link-target")
async def link_target_to_objective(
    objective_id: int,
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_write_role("admin", "super_admin", "manager")),
):
    """Link an existing Department Target to a Strategic Objective."""
    obj_res = await db.execute(select(StrategicObjective).where(StrategicObjective.id == objective_id))
    obj = obj_res.scalar_one_or_none()
    if not obj:
        raise HTTPException(status_code=404, detail="Strategic objective not found")

    target_res = await db.execute(select(Target).where(Target.id == target_id))
    target = target_res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")

    target.strategic_objective_id = objective_id
    await db.flush()
    return {"message": f"Target '{target.title}' linked to Objective '{obj.title}'", "status": "success"}


@router.get("/{objective_id}/alignment-tree", response_model=AlignmentNode)
async def get_alignment_tree(
    objective_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns the complete hierarchical alignment tree:
    StrategicObjective -> Department Targets -> Manager Tasks -> Employee Goals.
    """
    result = await db.execute(
        select(StrategicObjective)
        .options(
            selectinload(StrategicObjective.owner),
            selectinload(StrategicObjective.targets)
            .selectinload(Target.tasks)
            .selectinload(Task.goals)
            .selectinload(Goal.owner),
        )
        .where(StrategicObjective.id == objective_id)
    )
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(status_code=404, detail="Strategic objective not found")

    target_nodes = []
    for tgt in obj.targets:
        task_nodes = []
        for tsk in tgt.tasks:
            goal_nodes = []
            for g in tsk.goals:
                goal_nodes.append(AlignmentNode(
                    id=g.id,
                    title=g.title,
                    type="goal",
                    progress=g.progress,
                    status=g.status,
                    owner=g.owner.name if g.owner else "Unassigned",
                    children=[],
                ))
            task_nodes.append(AlignmentNode(
                id=tsk.id,
                title=tsk.title,
                type="task",
                progress=tsk.progress,
                status=tsk.status,
                owner=f"Target #{tgt.id}",
                children=goal_nodes,
            ))
        target_nodes.append(AlignmentNode(
            id=tgt.id,
            title=tgt.title,
            type="target",
            progress=tgt.progress,
            status=tgt.status,
            owner=f"Manager #{tgt.manager_id}" if tgt.manager_id else "Unassigned",
            children=task_nodes,
        ))

    serialized = serialize_objective(obj)
    return AlignmentNode(
        id=obj.id,
        title=obj.title,
        type="objective",
        progress=serialized["progress"],
        status=obj.status,
        owner=obj.owner.name if obj.owner else "Corporate",
        children=target_nodes,
    )
