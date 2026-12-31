from __future__ import annotations
"""Global Search Route — strictly role-scoped search across goals, tasks, targets, objectives & people."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.goal import Goal
from app.models.strategic_objective import StrategicObjective
from app.models.target import Target, Task
from app.models.user import User

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("")
async def global_search(
    q: str = Query(..., min_length=2, max_length=100, description="Search term"),
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Search workspace entities respecting RBAC visibility:
    - employee: own goals, assigned tasks, strategic objectives (no other users' private goals)
    - manager: own + direct reports' goals/users, team tasks, targets, objectives
    - admin / super_admin: organization-wide visibility
    """
    pattern = f"%{q.strip()}%"
    role = current_user.role
    results: list[dict] = []

    # 1. Goals (role-scoped)
    goal_stmt = select(Goal).where(
        or_(Goal.title.ilike(pattern), Goal.description.ilike(pattern))
    )
    if role == "employee":
        goal_stmt = goal_stmt.where(Goal.user_id == current_user.id)
    elif role == "manager":
        sub_res = await db.execute(select(User.id).where(User.manager_id == current_user.id))
        team_ids = [r[0] for r in sub_res.all()] + [current_user.id]
        goal_stmt = goal_stmt.where(Goal.user_id.in_(team_ids))

    goals_res = await db.execute(goal_stmt.limit(limit))
    goal_href = (
        "/employee/goals"
        if role == "employee"
        else "/manager/dashboard"
        if role == "manager"
        else "/admin/dashboard"
    )
    for g in goals_res.scalars().all():
        results.append(
            {
                "type": "goal",
                "id": g.id,
                "title": g.title,
                "subtitle": f"{round(float(g.progress or 0))}% · {g.status}",
                "href": goal_href,
            }
        )

    # 2. Tasks (role-scoped)
    task_stmt = select(Task).where(
        or_(Task.title.ilike(pattern), Task.description.ilike(pattern))
    )
    if role == "employee":
        task_stmt = task_stmt.where(Task.assigned_to == current_user.id)
    elif role == "manager":
        target_res = await db.execute(select(Target.id).where(Target.manager_id == current_user.id))
        target_ids = [r[0] for r in target_res.all()]
        if target_ids:
            task_stmt = task_stmt.where(
                or_(Task.assigned_to == current_user.id, Task.target_id.in_(target_ids))
            )
        else:
            task_stmt = task_stmt.where(Task.assigned_to == current_user.id)

    tasks_res = await db.execute(task_stmt.limit(limit))
    task_href = "/employee/tasks" if role == "employee" else "/manager/tasks"
    for t in tasks_res.scalars().all():
        results.append(
            {
                "type": "task",
                "id": t.id,
                "title": t.title,
                "subtitle": f"{round(float(t.progress or 0))}% · {t.status}",
                "href": task_href,
            }
        )

    # 3. Targets (manager/admin/super_admin)
    if role in ("manager", "admin", "super_admin"):
        tgt_stmt = select(Target).where(
            or_(Target.title.ilike(pattern), Target.description.ilike(pattern))
        )
        if role == "manager":
            tgt_stmt = tgt_stmt.where(Target.manager_id == current_user.id)
        tgts_res = await db.execute(tgt_stmt.limit(limit))
        tgt_href = "/manager/tasks" if role == "manager" else "/admin/targets"
        for tgt in tgts_res.scalars().all():
            results.append(
                {
                    "type": "target",
                    "id": tgt.id,
                    "title": tgt.title,
                    "subtitle": f"{round(float(tgt.progress or 0))}% · {tgt.status}",
                    "href": tgt_href,
                }
            )

    # 4. Strategic Objectives (readable by all authenticated roles)
    obj_res = await db.execute(
        select(StrategicObjective)
        .where(
            or_(
                StrategicObjective.title.ilike(pattern),
                StrategicObjective.pillar.ilike(pattern),
            )
        )
        .limit(limit)
    )
    for obj in obj_res.scalars().all():
        results.append(
            {
                "type": "objective",
                "id": obj.id,
                "title": obj.title,
                "subtitle": f"{obj.pillar or 'Objective'} · {round(float(obj.progress or 0))}%",
                "href": "/admin/targets" if role in ("admin", "super_admin") else "/manager/dashboard",
            }
        )

    # 5. People (manager sees direct reports; admin/super_admin see org users)
    if role in ("manager", "admin", "super_admin"):
        user_stmt = select(User).where(
            or_(
                User.name.ilike(pattern),
                User.email.ilike(pattern),
                User.department.ilike(pattern),
            )
        )
        if role == "manager":
            user_stmt = user_stmt.where(
                or_(User.manager_id == current_user.id, User.admin_id == current_user.id)
            )
        users_res = await db.execute(user_stmt.limit(limit))
        user_href = "/manager/my-team" if role == "manager" else "/admin/users"
        for u in users_res.scalars().all():
            results.append(
                {
                    "type": "user",
                    "id": u.id,
                    "title": u.name,
                    "subtitle": f"{u.role.replace('_', ' ').title()} · {u.department or u.email}",
                    "href": user_href,
                }
            )

    return {"query": q, "results": results}
