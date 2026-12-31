from __future__ import annotations
"""Notification Routes — DB-backed user notifications and read state."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.notification import Notification
from app.models.user import User
from app.services.notification_service import get_user_notifications, mark_all_read

router = APIRouter(prefix="/notifications", tags=["Notifications"])


def _serialize(notif: Notification) -> dict:
    return {
        "id": notif.id,
        "title": notif.title,
        "message": notif.message,
        "type": notif.type,
        "is_read": bool(notif.is_read),
        "created_at": notif.created_at.isoformat() if notif.created_at else None,
    }


@router.get("")
async def list_notifications(
    unread_only: bool = Query(False, description="Only return unread notifications"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List notifications belonging strictly to the authenticated user."""
    items = await get_user_notifications(db, current_user.id, unread_only=unread_only)
    unread_res = await db.execute(
        select(func.count(Notification.id)).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False,  # noqa: E712
        )
    )
    unread_count = int(unread_res.scalar() or 0)
    return {
        "items": [_serialize(n) for n in items],
        "unread_count": unread_count,
    }


@router.patch("/{notification_id}/read")
async def mark_notification_read(
    notification_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a single notification as read (owner-only)."""
    result = await db.execute(
        select(Notification).where(Notification.id == notification_id)
    )
    notif = result.scalar_one_or_none()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notif.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this notification")

    notif.is_read = True
    await db.flush()
    await db.refresh(notif)
    return _serialize(notif)


@router.post("/read-all")
async def mark_all_notifications_read(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark all unread notifications for the authenticated user as read."""
    await mark_all_read(db, current_user.id)
    return {"status": "ok"}
