from __future__ import annotations
import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Add backend directory to sys.path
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
from app.models.target import Target, Task, TaskAssignee, TaskDependency
from app.models.strategic_objective import StrategicObjective
from app.models.organization import Organization
from app.models.audit_log import AuditLog
from app.services.audit_service import log_action


@pytest.mark.asyncio
async def test_strategic_objective_crud_and_alignment_tree():
    """Verify Strategic Objective creation, target linking, progress rollup, and hierarchical alignment tree."""
    async with async_session() as db:
        # Cleanup
        await db.execute(delete(User).where(User.email == "so_admin@example.com"))
        admin = User(
            name="Executive Leader",
            email="so_admin@example.com",
            password_hash=hash_password("password123"),
            role="super_admin",
            is_active=True,
            is_approved=True,
        )
        db.add(admin)
        await db.commit()
        await db.refresh(admin)

        token = create_access_token({"sub": str(admin.id), "role": admin.role, "v": admin.token_version})

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        auth_headers = {"Authorization": f"Bearer {token}"}

        # 1. Create Strategic Objective
        create_resp = await client.post(
            "/strategic-objectives",
            headers=auth_headers,
            json={
                "title": "Enterprise Global Expansion 2026",
                "description": "Expand cloud operations and high-touch customer support across 3 regions",
                "pillar": "Revenue Growth",
                "target_value": 10000000.0,
                "current_value": 2500000.0,
                "unit": "USD",
                "status": "active",
            },
        )
        assert create_resp.status_code == 201
        so_data = create_resp.json()
        so_id = so_data["id"]
        assert so_data["title"] == "Enterprise Global Expansion 2026"
        assert so_data["pillar"] == "Revenue Growth"

        # 2. Setup Targets, Tasks, and Goals in DB
        async with async_session() as db:
            tgt1 = Target(
                title="Launch APAC Cloud Infrastructure",
                progress=80.0,
                status="active",
                strategic_objective_id=so_id,
            )
            tgt2 = Target(
                title="Establish Tier-1 Support Center",
                progress=40.0,
                status="active",
                strategic_objective_id=so_id,
            )
            db.add_all([tgt1, tgt2])
            await db.commit()
            await db.refresh(tgt1)
            await db.refresh(tgt2)

            task1 = Task(
                target_id=tgt1.id,
                title="Provision Kubernetes Clusters",
                progress=90.0,
                status="in_progress",
            )
            db.add(task1)
            await db.commit()
            await db.refresh(task1)

            goal1 = Goal(
                user_id=admin.id,
                task_id=task1.id,
                title="Configure Multi-Region Ingress Controllers",
                progress=95.0,
                status="in_progress",
            )
            db.add(goal1)
            await db.commit()

        # 3. Verify Rollup Progress (average of 80.0 and 40.0 = 60.0)
        get_resp = await client.get(f"/strategic-objectives/{so_id}", headers=auth_headers)
        assert get_resp.status_code == 200
        get_data = get_resp.json()
        assert get_data["targets_count"] == 2
        assert get_data["progress"] == 60.0

        # 4. Verify Hierarchical Alignment Tree
        tree_resp = await client.get(f"/strategic-objectives/{so_id}/alignment-tree", headers=auth_headers)
        assert tree_resp.status_code == 200
        tree = tree_resp.json()
        assert tree["type"] == "objective"
        assert tree["id"] == so_id
        assert len(tree["children"]) == 2  # 2 targets

        # Find tgt1 in children
        target_nodes = {node["id"]: node for node in tree["children"]}
        assert tgt1.id in target_nodes
        tgt1_node = target_nodes[tgt1.id]
        assert tgt1_node["type"] == "target"
        assert len(tgt1_node["children"]) == 1  # task1
        task1_node = tgt1_node["children"][0]
        assert task1_node["type"] == "task"
        assert len(task1_node["children"]) == 1  # goal1
        assert task1_node["children"][0]["type"] == "goal"

        # 5. Delete Strategic Objective and verify child targets unlinked
        del_resp = await client.delete(f"/strategic-objectives/{so_id}", headers=auth_headers)
        assert del_resp.status_code == 204

        async with async_session() as db:
            refreshed_tgt = (await db.execute(select(Target).where(Target.id == tgt1.id))).scalar_one()
            assert refreshed_tgt.strategic_objective_id is None


@pytest.mark.asyncio
async def test_task_dependency_cycle_prevention():
    """Verify that adding task dependencies prevents cycles via DFS reachable checks and self-dependencies."""
    async with async_session() as db:
        # Create test admin
        await db.execute(delete(User).where(User.email == "dep_admin@example.com"))
        admin = User(
            name="Dependency Manager",
            email="dep_admin@example.com",
            password_hash=hash_password("password123"),
            role="manager",
            is_active=True,
            is_approved=True,
        )
        db.add(admin)
        await db.commit()
        await db.refresh(admin)

        token = create_access_token({"sub": str(admin.id), "role": admin.role, "v": admin.token_version})

        # Create target and 3 tasks: A, B, C
        tgt = Target(title="Dependency Pipeline Target")
        db.add(tgt)
        await db.commit()
        await db.refresh(tgt)

        task_a = Task(target_id=tgt.id, title="Task A: Schema Design")
        task_b = Task(target_id=tgt.id, title="Task B: Backend Service")
        task_c = Task(target_id=tgt.id, title="Task C: Frontend UI")
        db.add_all([task_a, task_b, task_c])
        await db.commit()
        await db.refresh(task_a)
        await db.refresh(task_b)
        await db.refresh(task_c)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        auth_headers = {"Authorization": f"Bearer {token}"}

        # 1. Add valid dependency: B depends on A (A -> B)
        resp1 = await client.post(
            f"/dependencies/add?task_id={task_b.id}&depends_on_id={task_a.id}",
            headers=auth_headers,
        )
        assert resp1.status_code == 200
        assert resp1.json()["status"] == "created"

        # 2. Add valid dependency: C depends on B (B -> C)
        resp2 = await client.post(
            f"/dependencies/add?task_id={task_c.id}&depends_on_id={task_b.id}",
            headers=auth_headers,
        )
        assert resp2.status_code == 200
        assert resp2.json()["status"] == "created"

        # 3. Attempt cyclic dependency: A depends on C (creates cycle A -> B -> C -> A)
        cycle_resp = await client.post(
            f"/dependencies/add?task_id={task_a.id}&depends_on_id={task_c.id}",
            headers=auth_headers,
        )
        assert cycle_resp.status_code == 400
        assert "Cyclic dependency detected" in cycle_resp.json()["detail"]

        # 4. Attempt self-dependency: A depends on A
        self_resp = await client.post(
            f"/dependencies/add?task_id={task_a.id}&depends_on_id={task_a.id}",
            headers=auth_headers,
        )
        assert self_resp.status_code == 400
        assert "cannot depend on itself" in self_resp.json()["detail"]

        # 5. Remove dependency: C depends on B
        rem_resp = await client.delete(
            f"/dependencies/remove?task_id={task_c.id}&depends_on_id={task_b.id}",
            headers=auth_headers,
        )
        assert rem_resp.status_code == 200
        assert rem_resp.json()["status"] == "removed"


@pytest.mark.asyncio
async def test_dependency_blocked_tasks_and_dag_graph():
    """Verify that blocked-tasks correctly detects uncompleted upstream blockers and dag-graph exports complete topology."""
    async with async_session() as db:
        await db.execute(delete(User).where(User.email == "dag_emp@example.com"))
        emp = User(
            name="DAG Employee",
            email="dag_emp@example.com",
            password_hash=hash_password("password123"),
            role="employee",
            is_active=True,
            is_approved=True,
        )
        db.add(emp)
        await db.commit()
        await db.refresh(emp)

        token = create_access_token({"sub": str(emp.id), "role": emp.role, "v": emp.token_version})

        tgt = Target(title="Topology Testing Target")
        db.add(tgt)
        await db.commit()
        await db.refresh(tgt)

        t_upstream = Task(target_id=tgt.id, title="Prerequisite API Spec", status="in_progress", progress=50.0)
        t_blocked = Task(target_id=tgt.id, title="Dependent Integration Code", status="pending", progress=0.0)
        db.add_all([t_upstream, t_blocked])
        await db.commit()
        await db.refresh(t_upstream)
        await db.refresh(t_blocked)

        dep = TaskDependency(task_id=t_blocked.id, depends_on_id=t_upstream.id)
        db.add(dep)
        await db.commit()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        auth_headers = {"Authorization": f"Bearer {token}"}

        # 1. Check blocked-tasks: t_blocked must be listed
        blocked_resp = await client.get(f"/dependencies/blocked-tasks?target_id={tgt.id}", headers=auth_headers)
        assert blocked_resp.status_code == 200
        blocked_data = blocked_resp.json()
        assert blocked_data["total_blocked"] == 1
        blocked_item = blocked_data["blocked_tasks"][0]
        assert blocked_item["task_id"] == t_blocked.id
        assert len(blocked_item["blocking_dependencies"]) == 1
        assert blocked_item["blocking_dependencies"][0]["id"] == t_upstream.id

        # 2. Check DAG Graph endpoint
        dag_resp = await client.get(f"/dependencies/dag-graph/{tgt.id}", headers=auth_headers)
        assert dag_resp.status_code == 200
        dag = dag_resp.json()
        assert dag["total_nodes"] == 2
        assert dag["total_edges"] == 1
        assert dag["edges"][0]["source"] == t_upstream.id
        assert dag["edges"][0]["target"] == t_blocked.id

        # 3. Complete t_upstream and verify t_blocked is no longer blocked
        async with async_session() as db:
            up_task = (await db.execute(select(Task).where(Task.id == t_upstream.id))).scalar_one()
            up_task.status = "completed"
            up_task.progress = 100.0
            await db.commit()

        blocked_resp_after = await client.get(f"/dependencies/blocked-tasks?target_id={tgt.id}", headers=auth_headers)
        assert blocked_resp_after.status_code == 200
        assert blocked_resp_after.json()["total_blocked"] == 0


@pytest.mark.asyncio
async def test_tenant_middleware_and_organization_seeding():
    """Verify TenantMiddleware never trusts unauthenticated X-Organization-Id spoofing."""
    from app.middleware.tenant import resolve_authorized_tenant_id

    await create_tables()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Unauthenticated spoofed header must fall back to default org #1
        resp_org = await client.get("/health", headers={"X-Organization-Id": "99"})
        assert resp_org.status_code == 200
        assert resp_org.headers.get("X-Organization-Id") == "1"

        # Request with default fallback
        resp_default = await client.get("/health")
        assert resp_default.status_code == 200
        assert resp_default.headers.get("X-Organization-Id") == "1"

    # Non-super-admin users stay locked to their own org; super_admin can switch
    assert resolve_authorized_tenant_id(user_org_id=5, requested_org_id=99, role="admin") == 5
    assert resolve_authorized_tenant_id(user_org_id=5, requested_org_id=99, role="employee") == 5
    assert resolve_authorized_tenant_id(user_org_id=1, requested_org_id=99, role="super_admin") == 99


@pytest.mark.asyncio
async def test_compliance_audit_export_integrity():
    """Verify that /admin/compliance/audit-export validates individual cryptographic HMAC signatures and chain integrity."""
    async with async_session() as db:
        await db.execute(delete(User).where(User.email == "audit_sa@example.com"))
        sa = User(
            name="Audit Super Admin",
            email="audit_sa@example.com",
            password_hash=hash_password("password123"),
            role="super_admin",
            is_active=True,
            is_approved=True,
        )
        db.add(sa)
        await db.commit()
        await db.refresh(sa)

        token = create_access_token({"sub": str(sa.id), "role": sa.role, "v": sa.token_version})

        # Generate fresh HMAC-chained audit log entries
        await log_action(
            db,
            user_id=sa.id,
            action="policy_amendment",
            entity_type="compliance",
            entity_id=101,
            new_value={"retention_days": 365},
        )
        await log_action(
            db,
            user_id=sa.id,
            action="credential_rotation",
            entity_type="security",
            entity_id=102,
            new_value={"key": "rotated"},
        )
        await db.commit()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        auth_headers = {"Authorization": f"Bearer {token}"}
        resp = await client.get("/admin/compliance/audit-export", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()

        assert data["status"] == "success"
        assert data["exported_by"] == "audit_sa@example.com"
        assert data["total_records"] >= 2
        assert data["chain_intact"] is True

        for record in data["records"]:
            assert record["signature_valid"] is True
            assert record["entry_hash"] is not None


if __name__ == "__main__":
    asyncio.run(test_strategic_objective_crud_and_alignment_tree())
    asyncio.run(test_task_dependency_cycle_prevention())
    asyncio.run(test_dependency_blocked_tasks_and_dag_graph())
    asyncio.run(test_tenant_middleware_and_organization_seeding())
    asyncio.run(test_compliance_audit_export_integrity())
    print("\n==========================================")
    print("All Phase C Enterprise V3 tests PASSED!")
    print("==========================================\n")
