"""Tests for GoalForge AI v3.0 core APIs: Notifications, Cycles, and Role-Scoped Search."""

from datetime import datetime, timezone
import httpx
import pytest
from sqlalchemy import delete

from app.core.database import async_session, create_tables
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.cycle import Cycle
from app.models.goal import Goal
from app.models.notification import Notification
from app.models.user import User


def _auth_header(user: User) -> dict[str, str]:
    token = create_access_token({"sub": str(user.id), "role": user.role, "v": user.token_version})
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_notifications_lifecycle_and_idor_protection():
    await create_tables()
    async with async_session() as db:
        await db.execute(delete(Notification))
        await db.execute(delete(User).where(User.email.in_(["v30_n1@example.com", "v30_n2@example.com"])))
        u1 = User(
            name="Notif Owner",
            email="v30_n1@example.com",
            password_hash=hash_password("password123"),
            role="employee",
            is_active=True,
            is_approved=True,
        )
        u2 = User(
            name="Notif Other",
            email="v30_n2@example.com",
            password_hash=hash_password("password123"),
            role="employee",
            is_active=True,
            is_approved=True,
        )
        db.add_all([u1, u2])
        await db.commit()
        await db.refresh(u1)
        await db.refresh(u2)

        n1 = Notification(user_id=u1.id, title="Goal Approved", message="Nice work", type="approval")
        n2 = Notification(user_id=u1.id, title="Check-in Due", message="Submit Friday", type="reminder")
        db.add_all([n1, n2])
        await db.commit()
        await db.refresh(n1)
        await db.refresh(n2)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Owner lists notifications
        r_list = await client.get("/notifications", headers=_auth_header(u1))
        assert r_list.status_code == 200
        body = r_list.json()
        assert body["unread_count"] == 2
        assert len(body["items"]) == 2

        # Other user cannot mark u1's notification read (IDOR check)
        r_idor = await client.patch(f"/notifications/{n1.id}/read", headers=_auth_header(u2))
        assert r_idor.status_code == 403

        # Owner marks one read
        r_one = await client.patch(f"/notifications/{n1.id}/read", headers=_auth_header(u1))
        assert r_one.status_code == 200
        assert r_one.json()["is_read"] is True

        # Unread-only filter returns 1
        r_unread = await client.get("/notifications?unread_only=true", headers=_auth_header(u1))
        assert r_unread.status_code == 200
        assert r_unread.json()["unread_count"] == 1
        assert len(r_unread.json()["items"]) == 1

        # Mark all read
        r_all = await client.post("/notifications/read-all", headers=_auth_header(u1))
        assert r_all.status_code == 200
        r_after = await client.get("/notifications", headers=_auth_header(u1))
        assert r_after.json()["unread_count"] == 0


@pytest.mark.asyncio
async def test_cycles_crud_rbac_and_single_active():
    await create_tables()
    async with async_session() as db:
        await db.execute(delete(Cycle))
        await db.execute(delete(Goal).where(Goal.title == "v30 Cycle Goal"))
        await db.execute(delete(User).where(User.email.in_(["v30_adm@example.com", "v30_emp@example.com"])))
        admin = User(
            name="Cycle Admin",
            email="v30_adm@example.com",
            password_hash=hash_password("password123"),
            role="admin",
            is_active=True,
            is_approved=True,
        )
        emp = User(
            name="Cycle Emp",
            email="v30_emp@example.com",
            password_hash=hash_password("password123"),
            role="employee",
            is_active=True,
            is_approved=True,
        )
        db.add_all([admin, emp])
        await db.commit()
        await db.refresh(admin)
        await db.refresh(emp)

        # Seed a goal falling in an isolated Q1 2031 window
        g = Goal(
            user_id=emp.id,
            title="v30 Cycle Goal",
            progress=65.0,
            deadline=datetime(2031, 2, 15, tzinfo=timezone.utc),
            status="approved",
        )
        db.add(g)
        await db.commit()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Employee cannot create cycles
        r_forbid = await client.post(
            "/cycles",
            json={
                "name": "Unauthorized Q1",
                "start_date": "2031-01-01T00:00:00Z",
                "end_date": "2031-03-31T23:59:59Z",
            },
            headers=_auth_header(emp),
        )
        assert r_forbid.status_code == 403

        # Admin creates Q1 2031 active
        r_c1 = await client.post(
            "/cycles",
            json={
                "name": "Q1 2031",
                "start_date": "2031-01-01T00:00:00Z",
                "end_date": "2031-03-31T23:59:59Z",
                "activate": True,
            },
            headers=_auth_header(admin),
        )
        assert r_c1.status_code == 201
        c1 = r_c1.json()
        assert c1["is_active"] is True
        assert c1["goals_count"] == 1
        assert c1["avg_progress"] == 65.0

        # Creating & activating Q2 2031 automatically closes Q1 2031
        r_c2 = await client.post(
            "/cycles",
            json={
                "name": "Q2 2031",
                "start_date": "2031-04-01T00:00:00Z",
                "end_date": "2031-06-30T23:59:59Z",
                "activate": True,
            },
            headers=_auth_header(admin),
        )
        assert r_c2.status_code == 201
        c2 = r_c2.json()

        r_active = await client.get("/cycles/active", headers=_auth_header(emp))
        assert r_active.status_code == 200
        assert r_active.json()["id"] == c2["id"]

        # Close Q2
        r_close = await client.post(f"/cycles/{c2['id']}/close", headers=_auth_header(admin))
        assert r_close.status_code == 200
        assert r_close.json()["is_active"] is False
        assert r_close.json()["status"] == "closed"


@pytest.mark.asyncio
async def test_global_search_respects_rbac():
    await create_tables()
    async with async_session() as db:
        await db.execute(delete(Goal).where(Goal.title.like("%QuantumSearchToken%")))
        await db.execute(delete(User).where(User.email.in_(["v30_s1@example.com", "v30_s2@example.com", "v30_sadm@example.com"])))
        e1 = User(name="Alice Search", email="v30_s1@example.com", password_hash=hash_password("pw"), role="employee", is_active=True, is_approved=True)
        e2 = User(name="Bob Search", email="v30_s2@example.com", password_hash=hash_password("pw"), role="employee", is_active=True, is_approved=True)
        adm = User(name="Admin Search", email="v30_sadm@example.com", password_hash=hash_password("pw"), role="admin", is_active=True, is_approved=True)
        db.add_all([e1, e2, adm])
        await db.commit()
        for u in (e1, e2, adm):
            await db.refresh(u)

        db.add_all([
            Goal(user_id=e1.id, title="Alice QuantumSearchToken Goal", progress=40.0, status="draft"),
            Goal(user_id=e2.id, title="Bob QuantumSearchToken Secret", progress=80.0, status="draft"),
        ])
        await db.commit()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Employee 1 MUST NOT see Employee 2's goal or user search results
        r_emp = await client.get("/search?q=QuantumSearchToken", headers=_auth_header(e1))
        assert r_emp.status_code == 200
        titles_emp = [item["title"] for item in r_emp.json()["results"]]
        assert "Alice QuantumSearchToken Goal" in titles_emp
        assert "Bob QuantumSearchToken Secret" not in titles_emp

        # Admin sees both goals
        r_adm = await client.get("/search?q=QuantumSearchToken", headers=_auth_header(adm))
        assert r_adm.status_code == 200
        titles_adm = [item["title"] for item in r_adm.json()["results"]]
        assert "Alice QuantumSearchToken Goal" in titles_adm
        assert "Bob QuantumSearchToken Secret" in titles_adm
