import asyncio
import os
import sys
from pathlib import Path

# Add backend directory to path
backend_dir = Path(__file__).resolve().parents[1]
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

import pytest
import httpx
from sqlalchemy import select, delete, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.real_main import app
from app.core.database import async_session, create_tables
from app.core.security import hash_password, create_access_token
from app.models.user import User
from app.models.goal import Goal
from app.models.target import Target, Task, TaskAssignee
from app.models.work_points_transaction import PointTransaction
from app.services.work_points import award_points, get_user_points


@pytest.mark.asyncio
async def test_work_points_idempotency():
    """Verify that award_points is strictly idempotent when related_entity_type and related_entity_id are provided."""
    async with async_session() as db:
        res = await db.execute(select(User).where(User.email == "idemp_test_user@example.com"))
        user = res.scalar_one_or_none()
        if not user:
            user = User(
                name="Idempotency Test User",
                email="idemp_test_user@example.com",
                password_hash=hash_password("password123"),
                role="employee",
                work_points=100.0,
                is_active=True,
                is_approved=True,
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)

        user_id = user.id
        initial_points = user.work_points

        # First award
        points_1 = await award_points(
            db,
            user_id=user_id,
            amount=15.0,
            reason="task_early",
            related_entity_type="task",
            related_entity_id=98765,
        )
        assert points_1 == initial_points + 15.0

        # Second award with identical parameters (simulating retry or duplicate webhook)
        points_2 = await award_points(
            db,
            user_id=user_id,
            amount=15.0,
            reason="task_early",
            related_entity_type="task",
            related_entity_id=98765,
        )
        # Must NOT double-award
        assert points_2 == points_1

        # Check transaction ledger has exactly 1 entry for this task
        tx_res = await db.execute(
            select(PointTransaction).where(
                PointTransaction.user_id == user_id,
                PointTransaction.related_entity_type == "task",
                PointTransaction.related_entity_id == 98765,
            )
        )
        txs = tx_res.scalars().all()
        assert len(txs) == 1
        assert txs[0].points_delta == 15


@pytest.mark.asyncio
async def test_impersonation_and_restore_session():
    """Verify that impersonated sessions are recognized and can be restored back to Super Admin identity."""
    async with async_session() as db:
        sa_res = await db.execute(select(User).where(User.email == "sa_test_actor@example.com"))
        sa = sa_res.scalar_one_or_none()
        if not sa:
            sa = User(
                name="Super Admin Actor",
                email="sa_test_actor@example.com",
                password_hash=hash_password("password123"),
                role="super_admin",
                is_active=True,
                is_approved=True,
            )
            db.add(sa)
        else:
            sa.is_active = True
            sa.role = "super_admin"

        target_res = await db.execute(select(User).where(User.email == "target_emp_test@example.com"))
        target = target_res.scalar_one_or_none()
        if not target:
            target = User(
                name="Target Employee",
                email="target_emp_test@example.com",
                password_hash=hash_password("password123"),
                role="employee",
                is_active=True,
                is_approved=True,
            )
            db.add(target)
        else:
            target.is_active = True
            target.role = "employee"

        await db.commit()
        await db.refresh(sa)
        await db.refresh(target)

        # Generate an impersonation token (Target sub, actor_id=sa.id, impersonating=True)
        impersonation_token = create_access_token({
            "sub": str(target.id),
            "role": target.role,
            "actor_id": sa.id,
            "impersonating": True,
            "v": target.token_version,
        })

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Check impersonation status
        resp = await client.get(
            "/auth/impersonation-status",
            headers={"Authorization": f"Bearer {impersonation_token}"}
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["impersonating"] is True
        assert data["actor_id"] == sa.id
        assert data["target_user"]["id"] == target.id

        # 2. Call restore-session
        restore_resp = await client.post(
            "/auth/restore-session",
            headers={"Authorization": f"Bearer {impersonation_token}"}
        )
        assert restore_resp.status_code == 200
        restore_data = restore_resp.json()
        assert restore_data["message"] == "Session restored successfully"
        assert restore_data["user"]["role"] == "super_admin"
        assert restore_data["user"]["id"] == sa.id
        assert "access_token" in restore_data


@pytest.mark.asyncio
async def test_admin_cannot_modify_super_admin():
    """Verify that a standard admin cannot modify, deactivate, or demote a super_admin."""
    async with async_session() as db:
        admin_res = await db.execute(select(User).where(User.email == "regular_admin_test@example.com"))
        admin_user = admin_res.scalar_one_or_none()
        if not admin_user:
            admin_user = User(
                name="Regular Admin",
                email="regular_admin_test@example.com",
                password_hash=hash_password("password123"),
                role="admin",
                is_active=True,
                is_approved=True,
            )
            db.add(admin_user)
        else:
            admin_user.is_active = True
            admin_user.role = "admin"

        sa_res = await db.execute(select(User).where(User.email == "target_sa_test@example.com"))
        target_sa = sa_res.scalar_one_or_none()
        if not target_sa:
            target_sa = User(
                name="Target Super Admin",
                email="target_sa_test@example.com",
                password_hash=hash_password("password123"),
                role="super_admin",
                is_active=True,
                is_approved=True,
            )
            db.add(target_sa)
        else:
            target_sa.name = "Target Super Admin"
            target_sa.is_active = True
            target_sa.role = "super_admin"

        await db.commit()
        await db.refresh(admin_user)
        await db.refresh(target_sa)

        admin_token = create_access_token({
            "sub": str(admin_user.id),
            "role": admin_user.role,
            "v": admin_user.token_version,
        })

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Standard admin attempts to update target_sa
        resp = await client.put(
            f"/admin/users/{target_sa.id}",
            json={"name": "Tampered Name", "is_active": False},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert resp.status_code == 403
        assert "Only super administrators can modify super administrator accounts" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_idor_goal_and_task_access_control():
    """Verify IDOR protections on Goals and Tasks across employees and managers."""
    async with async_session() as db:
        # Clean previous run users if any
        await db.execute(delete(User).where(User.email.in_([
            "m1_sec_test@example.com", "m2_sec_test@example.com",
            "emp1_sec_test@example.com", "emp2_sec_test@example.com"
        ])))
        await db.commit()

        # Manager 1 + Employee 1 (reports to M1)
        m1 = User(name="Manager One", email="m1_sec_test@example.com", password_hash="x", role="manager", is_active=True, is_approved=True)
        m2 = User(name="Manager Two", email="m2_sec_test@example.com", password_hash="x", role="manager", is_active=True, is_approved=True)
        db.add_all([m1, m2])
        await db.commit()
        await db.refresh(m1)
        await db.refresh(m2)

        emp1 = User(name="Emp One", email="emp1_sec_test@example.com", password_hash="x", role="employee", manager_id=m1.id, is_active=True, is_approved=True)
        emp2 = User(name="Emp Two", email="emp2_sec_test@example.com", password_hash="x", role="employee", manager_id=m2.id, is_active=True, is_approved=True)
        db.add_all([emp1, emp2])
        await db.commit()
        await db.refresh(emp1)
        await db.refresh(emp2)

        # Emp 1 Goal
        goal1 = Goal(user_id=emp1.id, title="Emp 1 Private Goal", status="pending", progress=0.0)
        db.add(goal1)

        # Target owned by Manager 1
        target1 = Target(title="M1 Project Target", manager_id=m1.id)
        db.add(target1)
        await db.commit()
        await db.refresh(goal1)
        await db.refresh(target1)

        # Task under Target 1
        task1 = Task(target_id=target1.id, title="Task Under M1 Target", assigned_to=emp1.id, status="pending")
        db.add(task1)
        await db.commit()
        await db.refresh(task1)

        emp1_token = create_access_token({"sub": str(emp1.id), "role": emp1.role, "v": emp1.token_version})
        emp2_token = create_access_token({"sub": str(emp2.id), "role": emp2.role, "v": emp2.token_version})
        m1_token = create_access_token({"sub": str(m1.id), "role": m1.role, "v": m1.token_version})
        m2_token = create_access_token({"sub": str(m2.id), "role": m2.role, "v": m2.token_version})

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Emp 2 cannot view Emp 1's goal
        res = await client.get(f"/goals/{goal1.id}", headers={"Authorization": f"Bearer {emp2_token}"})
        assert res.status_code == 403

        # 2. Emp 1 can view their own goal
        res = await client.get(f"/goals/{goal1.id}", headers={"Authorization": f"Bearer {emp1_token}"})
        assert res.status_code == 200

        # 3. M1 (Emp 1's manager) can view the goal
        res = await client.get(f"/goals/{goal1.id}", headers={"Authorization": f"Bearer {m1_token}"})
        assert res.status_code == 200

        # 4. M2 (not Emp 1's manager) cannot view the goal
        res = await client.get(f"/goals/{goal1.id}", headers={"Authorization": f"Bearer {m2_token}"})
        assert res.status_code == 403

        # 5. M2 cannot approve Emp 1's goal
        res = await client.post(f"/manager/goals/{goal1.id}/approve", json={"action": "approve"}, headers={"Authorization": f"Bearer {m2_token}"})
        assert res.status_code == 403

        # 6. M2 cannot modify Task under M1's target
        res = await client.put(f"/tasks/{task1.id}", json={"title": "Hacked Title"}, headers={"Authorization": f"Bearer {m2_token}"})
        assert res.status_code == 403

        # 7. M2 cannot delete Task under M1's target
        res = await client.delete(f"/tasks/{task1.id}", headers={"Authorization": f"Bearer {m2_token}"})
        assert res.status_code == 403

        # 8. M1 can update Task under M1's target
        res = await client.put(f"/tasks/{task1.id}", json={"title": "Updated by M1"}, headers={"Authorization": f"Bearer {m1_token}"})
        assert res.status_code == 200


@pytest.mark.asyncio
async def test_multi_assignee_copilot_context():
    """Verify that get_copilot_context includes tasks where the employee is in TaskAssignee."""
    from app.services.ai_service import get_copilot_context
    async with async_session() as db:
        await db.execute(delete(User).where(User.email.in_([
            "m_multi@example.com", "e_multi@example.com"
        ])))
        await db.commit()

        m = User(name="Manager Multi", email="m_multi@example.com", password_hash="x", role="manager", is_active=True, is_approved=True)
        e = User(name="Employee Multi", email="e_multi@example.com", password_hash="x", role="employee", is_active=True, is_approved=True)
        db.add_all([m, e])
        await db.commit()
        await db.refresh(m)
        await db.refresh(e)

        target = Target(title="Multi Project", manager_id=m.id)
        db.add(target)
        await db.commit()
        await db.refresh(target)

        # Task where e.id is NOT in assigned_to, but is in TaskAssignee
        task = Task(target_id=target.id, title="Shared Collaborative Deliverable", assigned_to=None, status="active")
        db.add(task)
        await db.commit()
        await db.refresh(task)

        ta = TaskAssignee(task_id=task.id, user_id=e.id)
        db.add(ta)
        await db.commit()

        context_str = await get_copilot_context(db, e)
        assert "Shared Collaborative Deliverable" in context_str



@pytest.mark.asyncio
async def test_registration_and_auth_rate_limiting():
    """Verify that /auth/register is throttled at 5/min and /auth/login is throttled at 15/min."""
    from starlette.requests import Request
    from starlette.types import Scope
    from starlette.responses import Response
    from app.middleware.rate_limit import RateLimitMiddleware, REGISTER_REQUESTS, AUTH_REQUESTS

    middleware = RateLimitMiddleware(app)
    test_ip = "198.51.100.99"
    REGISTER_REQUESTS[test_ip] = []
    AUTH_REQUESTS[test_ip] = []

    async def dummy_call_next(req):
        return Response("OK", status_code=200)

    # 1. Test Register rate limit (max 5)
    for _ in range(5):
        scope: Scope = {
            "type": "http",
            "method": "POST",
            "path": "/auth/register",
            "headers": [(b"x-forwarded-for", test_ip.encode())],
        }
        resp = await middleware.dispatch(Request(scope), dummy_call_next)
        assert resp.status_code == 200

    # 6th attempt must be 429
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/auth/register",
        "headers": [(b"x-forwarded-for", test_ip.encode())],
    }
    resp = await middleware.dispatch(Request(scope), dummy_call_next)
    assert resp.status_code == 429

    # 2. Test Login rate limit (max 15)
    for _ in range(15):
        scope = {
            "type": "http",
            "method": "POST",
            "path": "/auth/login",
            "headers": [(b"x-forwarded-for", test_ip.encode())],
        }
        resp = await middleware.dispatch(Request(scope), dummy_call_next)
        assert resp.status_code == 200

    # 16th attempt must be 429
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/auth/login",
        "headers": [(b"x-forwarded-for", test_ip.encode())],
    }
    resp = await middleware.dispatch(Request(scope), dummy_call_next)
    assert resp.status_code == 429


if __name__ == "__main__":
    async def run_all():
        print("Running V2.2 Security Hardening Test Suite...")
        await create_tables()
        await test_work_points_idempotency()
        print(" [PASS] test_work_points_idempotency")
        await test_impersonation_and_restore_session()
        print(" [PASS] test_impersonation_and_restore_session")
        await test_admin_cannot_modify_super_admin()
        print(" [PASS] test_admin_cannot_modify_super_admin")
        await test_idor_goal_and_task_access_control()
        print(" [PASS] test_idor_goal_and_task_access_control")
        await test_multi_assignee_copilot_context()
        print(" [PASS] test_multi_assignee_copilot_context")
        await test_registration_and_auth_rate_limiting()
        print(" [PASS] test_registration_and_auth_rate_limiting")
        print("\nALL V2.2 SECURITY HARDENING TESTS PASSED SUCCESSFULLY!")

    asyncio.run(run_all())
