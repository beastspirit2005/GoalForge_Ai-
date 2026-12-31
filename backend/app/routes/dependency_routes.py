from __future__ import annotations
"""Dependency Management Routes — task dependencies, DAG engine, cycle prevention, and impact analysis."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user, require_role
from app.core.database import get_db
from app.models.user import User
from app.models.target import Task, TaskDependency, Target

router = APIRouter(prefix="/dependencies", tags=["Dependency Management"])


async def _detect_cycle(db: AsyncSession, start_task_id: int, target_task_id: int) -> bool:
    """
    Checks if target_task_id is reachable from start_task_id via downstream dependencies.
    If so, adding an edge (target_task_id -> start_task_id) would create a cycle.
    """
    visited = set()
    stack = [start_task_id]
    while stack:
        current = stack.pop()
        if current == target_task_id:
            return True
        if current in visited:
            continue
        visited.add(current)

        # Get downstream dependents of current
        res = await db.execute(
            select(TaskDependency.task_id).where(TaskDependency.depends_on_id == current)
        )
        downstream = [row[0] for row in res.all()]
        for nxt in downstream:
            if nxt not in visited:
                stack.append(nxt)
    return False


@router.get("/task/{task_id}")
async def get_task_dependencies(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all dependencies for a task."""
    # Upstream (tasks this task depends on)
    upstream_result = await db.execute(
        select(TaskDependency.depends_on_id).where(TaskDependency.task_id == task_id)
    )
    upstream_ids = [row[0] for row in upstream_result.all()]

    # Downstream (tasks that depend on this task)
    downstream_result = await db.execute(
        select(TaskDependency.task_id).where(TaskDependency.depends_on_id == task_id)
    )
    downstream_ids = [row[0] for row in downstream_result.all()]

    # Batch-fetch upstream and downstream tasks in a single query (avoids N+1)
    all_ids = set(upstream_ids) | set(downstream_ids)
    task_map: dict[int, dict] = {}
    if all_ids:
        tasks_result = await db.execute(select(Task).where(Task.id.in_(all_ids)))
        for t in tasks_result.scalars().all():
            task_map[t.id] = {"id": t.id, "title": t.title, "status": t.status, "progress": t.progress}

    upstream_tasks = [task_map[uid] for uid in upstream_ids if uid in task_map]
    downstream_tasks = [task_map[did] for did in downstream_ids if did in task_map]

    return {
        "task_id": task_id,
        "upstream_dependencies": upstream_tasks,
        "downstream_dependents": downstream_tasks,
    }


@router.post("/add")
async def add_dependency(
    task_id: int,
    depends_on_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("manager", "team_lead", "admin", "super_admin")),
):
    """Add a dependency between tasks with DFS cycle prevention."""
    if task_id == depends_on_id:
        raise HTTPException(status_code=400, detail="A task cannot depend on itself")

    # Check both tasks exist
    for tid in (task_id, depends_on_id):
        result = await db.execute(select(Task).where(Task.id == tid))
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail=f"Task {tid} not found")

    # Check for existing
    existing = await db.execute(
        select(TaskDependency).where(
            TaskDependency.task_id == task_id,
            TaskDependency.depends_on_id == depends_on_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Dependency already exists")

    # Check for cyclic dependency: if task_id can reach depends_on_id downstream,
    # adding task_id -> depends_on_id creates a cycle.
    is_cyclic = await _detect_cycle(db, start_task_id=task_id, target_task_id=depends_on_id)
    if is_cyclic:
        raise HTTPException(status_code=400, detail="Cyclic dependency detected: task cannot depend on a downstream dependent")

    dep = TaskDependency(task_id=task_id, depends_on_id=depends_on_id)
    db.add(dep)
    await db.flush()

    return {"task_id": task_id, "depends_on_id": depends_on_id, "status": "created"}


@router.delete("/remove")
async def remove_dependency(
    task_id: int,
    depends_on_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("manager", "team_lead", "admin", "super_admin")),
):
    """Remove a dependency between tasks."""
    res = await db.execute(
        select(TaskDependency).where(
            TaskDependency.task_id == task_id,
            TaskDependency.depends_on_id == depends_on_id,
        )
    )
    dep = res.scalar_one_or_none()
    if not dep:
        raise HTTPException(status_code=404, detail="Dependency not found")
    await db.delete(dep)
    await db.flush()
    return {"task_id": task_id, "depends_on_id": depends_on_id, "status": "removed"}


@router.get("/blocked-tasks")
async def get_blocked_tasks(
    target_id: int | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns tasks that are blocked by one or more uncompleted upstream dependencies.
    A task is blocked if its own status != 'completed' and at least one task it depends on
    has status != 'completed'.
    """
    task_query = select(Task).where(Task.status != "completed")
    if target_id is not None:
        task_query = task_query.where(Task.target_id == target_id)

    tasks_res = await db.execute(task_query)
    incomplete_tasks = list(tasks_res.scalars().all())

    blocked_tasks = []
    for t in incomplete_tasks:
        up_res = await db.execute(
            select(TaskDependency.depends_on_id).where(TaskDependency.task_id == t.id)
        )
        upstream_ids = [row[0] for row in up_res.all()]
        if not upstream_ids:
            continue

        blockers = []
        for uid in upstream_ids:
            u_res = await db.execute(select(Task).where(Task.id == uid))
            upstream_task = u_res.scalar_one_or_none()
            if upstream_task and upstream_task.status != "completed":
                blockers.append({
                    "id": upstream_task.id,
                    "title": upstream_task.title,
                    "status": upstream_task.status,
                    "progress": upstream_task.progress,
                })

        if blockers:
            blocked_tasks.append({
                "task_id": t.id,
                "title": t.title,
                "status": t.status,
                "progress": t.progress,
                "target_id": t.target_id,
                "assigned_to": t.assigned_to,
                "blocking_dependencies": blockers,
                "blockers_count": len(blockers),
            })

    return {
        "target_id": target_id,
        "total_blocked": len(blocked_tasks),
        "blocked_tasks": blocked_tasks,
    }


@router.get("/dag-graph/{target_id}")
async def get_dag_graph(
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns topological DAG nodes and edges for all tasks in a target for visualization.
    """
    target_res = await db.execute(select(Target).where(Target.id == target_id))
    target = target_res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")

    tasks_res = await db.execute(select(Task).where(Task.target_id == target_id))
    tasks = list(tasks_res.scalars().all())
    task_ids = {t.id for t in tasks}

    dependencies = []
    if task_ids:
        deps_res = await db.execute(
            select(TaskDependency).where(TaskDependency.task_id.in_(task_ids))
        )
        dependencies = list(deps_res.scalars().all())

    nodes = [
        {
            "id": t.id,
            "title": t.title,
            "status": t.status,
            "progress": t.progress,
            "assigned_to": t.assigned_to,
            "target_id": t.target_id,
        }
        for t in tasks
    ]

    edges = [
        {
            "source": d.depends_on_id,
            "target": d.task_id,
            "depends_on_id": d.depends_on_id,
            "task_id": d.task_id,
        }
        for d in dependencies
    ]

    return {
        "target_id": target.id,
        "target_title": target.title,
        "nodes": nodes,
        "edges": edges,
        "total_nodes": len(nodes),
        "total_edges": len(edges),
    }


@router.get("/impact-analysis/{task_id}")
async def impact_analysis(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("manager", "team_lead", "admin", "super_admin")),
):
    """Analyze downstream impact if a task is delayed."""
    task_result = await db.execute(select(Task).where(Task.id == task_id))
    source_task = task_result.scalar_one_or_none()
    if not source_task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Walk the dependency graph (BFS)
    visited = set()
    queue = [task_id]
    affected_tasks = []
    affected_target_ids = set()

    while queue:
        current = queue.pop(0)
        if current in visited:
            continue
        visited.add(current)

        # Find downstream tasks
        downstream_result = await db.execute(
            select(TaskDependency.task_id).where(TaskDependency.depends_on_id == current)
        )
        for (downstream_id,) in downstream_result.all():
            if downstream_id not in visited:
                queue.append(downstream_id)
                t_result = await db.execute(select(Task).where(Task.id == downstream_id))
                t = t_result.scalar_one_or_none()
                if t:
                    affected_tasks.append({
                        "task_id": t.id,
                        "title": t.title,
                        "status": t.status,
                        "target_id": t.target_id,
                    })
                    if t.target_id:
                        affected_target_ids.add(t.target_id)

    # Get affected target details
    affected_targets = []
    for tid in affected_target_ids:
        target_result = await db.execute(select(Target).where(Target.id == tid))
        target = target_result.scalar_one_or_none()
        if target:
            affected_targets.append({"target_id": target.id, "title": target.title})

    # Estimate delay (simple heuristic: 2 days per dependency hop)
    estimated_delay = len(affected_tasks) * 2

    return {
        "source_task_id": task_id,
        "source_task_title": source_task.title,
        "affected_tasks": affected_tasks,
        "affected_targets": affected_targets,
        "total_affected_tasks": len(affected_tasks),
        "total_affected_targets": len(affected_targets),
        "estimated_delay_days": estimated_delay,
    }
