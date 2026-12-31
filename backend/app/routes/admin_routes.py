from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import require_role
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth_schema import UserResponse, UserUpdate, RegisterRequest, AdminUserUpdate
from app.services.audit_service import get_audit_logs, log_action
from app.services.auth_service import get_all_users, update_user, register_user
from app.services.goal_service import get_all_goals, get_goal_by_id, unlock_goal

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/users", response_model=list[UserResponse])
async def list_users(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin", "super_admin")),
):
    users = await get_all_users(db, skip, limit, current_user)
    # Filter out soft-deleted users so they disappear from the UI after deletion
    users = [u for u in users if u.is_active]
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "department": u.department,
            "manager_id": u.manager_id,
            "admin_id": u.admin_id,
            "is_active": u.is_active,
            "is_approved": u.is_approved,
        }
        for u in users
    ]


@router.post("/register")
async def register_admin_user(
    data: RegisterRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
):
    user = await register_user(db, data)
    await log_action(
        db, user_id=current_user.id, action="user_created",
        entity_type="user", entity_id=user.id,
        new_value={"name": user.name, "email": user.email, "role": user.role},
    )
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "department": user.department,
    }


@router.put("/users/{user_id}")
async def edit_user(
    user_id: int,
    data: AdminUserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
):
    if data.role is not None and current_user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admins can modify roles.")

    from sqlalchemy import select
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Protection: Only a super_admin can modify a super_admin account
    if user.role == "super_admin" and current_user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Only super administrators can modify super administrator accounts.")



    if data.role is not None and data.role != "super_admin" and user.role == "super_admin":
        super_admins = await db.execute(select(User).where(User.role == "super_admin", User.is_active == True))
        if len(super_admins.scalars().all()) <= 1:
            raise HTTPException(status_code=400, detail="Cannot demote the last super_admin.")

    user = await update_user(db, user, **data.model_dump(exclude_unset=True))
    await log_action(
        db, user_id=current_user.id, action="user_updated",
        entity_type="user", entity_id=user.id,
        new_value=data.model_dump(exclude_unset=True),
    )
    return {"id": user.id, "name": user.name, "role": user.role, "is_active": user.is_active}


@router.post("/users/{user_id}/approve")
async def approve_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("super_admin")),
):
    try:
        from sqlalchemy import select
        from app.services.email_service import EmailDeliveryError, send_approval_email
        import asyncio
        
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")



        user.is_approved = True
        await db.flush()
        await db.refresh(user)
        
        await log_action(
            db, user_id=current_user.id, action="user_approved",
            entity_type="user", entity_id=user.id,
        )
        
        def send_approval_email_safely():
            try:
                send_approval_email(user.email, user.name, user.role)
            except EmailDeliveryError as exc:
                import logging
                logging.getLogger("goalforge").warning("Approval email was not sent for user %s: %s", user.id, exc)

        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, send_approval_email_safely)

        return {"id": user.id, "is_approved": user.is_approved, "message": "User approved successfully"}
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

from app.core.auth import require_critical_otp

@router.delete("/users/{user_id}", dependencies=[Depends(require_critical_otp)])
async def delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("super_admin")),
):
    from sqlalchemy import select
    from sqlalchemy.exc import IntegrityError
    
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")


        
    if user.role == "super_admin":
        super_admins = await db.execute(select(User).where(User.role == "super_admin", User.is_active == True))
        if len(super_admins.scalars().all()) <= 1:
            raise HTTPException(status_code=400, detail="Cannot delete the last super_admin.")
        
    try:
        await db.delete(user)
        await db.flush()
    except IntegrityError:
        await db.rollback()
        # Fallback to soft delete if there are foreign key constraints
        user.is_active = False
        await db.flush()
        
    await log_action(
        db, user_id=current_user.id, action="user_deleted",
        entity_type="user", entity_id=user_id,
    )
    return {"message": "User deleted successfully"}


@router.post("/goals/{goal_id}/unlock")
async def admin_unlock(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
):
    goal = await get_goal_by_id(db, goal_id)
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    goal = await unlock_goal(db, goal)
    await log_action(
        db, user_id=current_user.id, action="goal_unlocked",
        entity_type="goal", entity_id=goal.id,
    )
    return {"status": goal.status, "message": "Goal unlocked"}


@router.get("/goals")
async def all_goals(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin", "super_admin")),
):
    goals = await get_all_goals(db, skip, limit, current_user)
    return [
        {
            "id": g.id,
            "user_id": g.user_id,
            "title": g.title,
            "status": g.status,
            "progress": g.progress,
            "risk": g.risk,
            "weightage": g.weightage,
            "deadline": g.deadline,
        }
        for g in goals
    ]


@router.get("/audit-logs")
async def audit_logs(
    entity_type: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
):
    logs = await get_audit_logs(db, skip=skip, limit=limit, entity_type=entity_type)
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "old_value": l.old_value,
            "new_value": l.new_value,
            "created_at": str(l.created_at) if l.created_at else None,
        }
        for l in logs
    ]


@router.get("/compliance/audit-export")
async def export_audit_logs_compliance(
    entity_type: str | None = None,
    skip: int = 0,
    limit: int = 500,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin", "super_admin")),
):
    """
    Enterprise Compliance Audit Log Export.
    Validates individual cryptographic HMAC signatures and chain integrity.
    """
    import hmac
    import hashlib
    from app.core.config import settings
    from datetime import datetime, timezone
    from sqlalchemy import select
    from app.models.audit_log import AuditLog

    query = select(AuditLog).order_by(AuditLog.id.asc()).offset(skip).limit(limit)
    if entity_type:
        query = query.where(AuditLog.entity_type == entity_type)
    result = await db.execute(query)
    logs = list(result.scalars().all())

    records = []
    chain_intact = True
    prev_observed_hash = None

    for idx, log in enumerate(logs):
        payload = f"{log.id}:{log.action}:{log.user_id}:{log.created_at}:{log.prev_hash or ''}"
        expected = hmac.new(
            settings.AUDIT_HMAC_KEY.encode("utf-8"),
            payload.encode("utf-8"),
            hashlib.sha256
        ).hexdigest()

        sig_valid = (expected == log.entry_hash) if log.entry_hash else False

        if idx > 0 and log.prev_hash != prev_observed_hash:
            chain_intact = False

        prev_observed_hash = log.entry_hash

        records.append({
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "old_value": log.old_value,
            "new_value": log.new_value,
            "created_at": str(log.created_at) if log.created_at else None,
            "prev_hash": log.prev_hash,
            "entry_hash": log.entry_hash,
            "signature_valid": sig_valid,
        })

    all_valid = all(r["signature_valid"] for r in records) if records else True

    return {
        "status": "success",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "exported_by": current_user.email,
        "total_records": len(records),
        "chain_intact": chain_intact and all_valid,
        "records": records,
    }

from pydantic import BaseModel
from app.services.settings_service import SystemSettingsCache

class SettingUpdate(BaseModel):
    key: str
    value: str
    is_public: bool = False

@router.get("/settings")
async def get_settings(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("admin", "super_admin")),
):
    await SystemSettingsCache.load_all()
    return SystemSettingsCache._cache

@router.put("/settings", dependencies=[Depends(require_critical_otp)])
async def update_settings(
    updates: list[SettingUpdate],
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("super_admin")),
):
    for update in updates:
        await SystemSettingsCache.set(update.key, update.value, update.is_public)
    
    await log_action(
        db, user_id=current_user.id, action="settings_updated",
        entity_type="system", entity_id=0,
        new_value=[u.model_dump() for u in updates]
    )
    return {"message": "Settings updated successfully"}

@router.post("/impersonate/{user_id}")
async def impersonate_user(
    user_id: int,
    response: Response,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("super_admin")),
):
    from sqlalchemy import select
    from app.services.auth_service import create_access_token
    
    result = await db.execute(select(User).where(User.id == user_id))
    target_user = result.scalar_one_or_none()
    
    if not target_user:
        raise HTTPException(status_code=404, detail="Target user not found")
        
    if target_user.role == "super_admin":
        raise HTTPException(status_code=403, detail="Cannot impersonate another super_admin")

    # Generate token with impersonation claims
    access_token = create_access_token(
        data={
            "sub": str(target_user.id),
            "v": target_user.token_version,
            "impersonating": True,
            "actor_id": current_user.id
        }
    )
    
    await log_action(
        db, user_id=current_user.id, action="impersonated_user",
        entity_type="user", entity_id=target_user.id
    )

    from app.core.config import settings
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
        path="/"
    )

    return {"access_token": access_token, "token_type": "bearer", "user": {
        "id": target_user.id,
        "name": target_user.name,
        "email": target_user.email,
        "role": target_user.role
    }}

@router.get("/gemini/models")
async def get_available_gemini_models(
    current_user: User = Depends(require_role("super_admin")),
):
    try:
        import google.generativeai as genai
        from app.services.settings_service import SystemSettingsCache
        from app.core.config import settings
        
        db_key = await SystemSettingsCache.get("GEMINI_API_KEY")
        api_key = db_key or settings.GEMINI_API_KEY
        
        if not api_key:
            return ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-1.5-flash", "gemini-1.5-pro"]
            
        genai.configure(api_key=api_key)
        models = genai.list_models()
        return [m.name.replace("models/", "") for m in models if "generateContent" in m.supported_generation_methods]
    except Exception as e:
        import logging
        logging.getLogger("goalforge").warning("Error fetching Gemini models: %s", e)
        return ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-1.5-flash", "gemini-1.5-pro"]

import psutil
import time
from sqlalchemy import text

BOOT_TIME = time.time()

@router.get("/health")
async def get_platform_health(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("super_admin")),
):
    try:
        # Check DB
        await db.execute(text("SELECT 1"))
        db_status = "Healthy"
    except Exception:
        db_status = "Disconnected"

    # Get active sessions roughly (users updated in last hour)
    try:
        from datetime import datetime, timedelta, timezone
        one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
        result = await db.execute(select(User).where(User.is_active == True, User.last_login_at >= one_hour_ago))
        active_sessions = len(result.scalars().all())
    except Exception:
        active_sessions = 0

    uptime_seconds = int(time.time() - BOOT_TIME)
    days = uptime_seconds // 86400
    hours = (uptime_seconds % 86400) // 3600
    minutes = (uptime_seconds % 3600) // 60
    
    uptime_str = f"{days}d {hours}h {minutes}m" if days > 0 else f"{hours}h {minutes}m"

    return {
        "status": "Operational" if db_status == "Healthy" else "Degraded",
        "db_connection": db_status,
        "version": "v2.1.0-enterprise",
        "active_sessions": active_sessions,
        "uptime": uptime_str,
        "cpu_percent": psutil.cpu_percent(interval=0.1),
        "memory_percent": psutil.virtual_memory().percent
    }
