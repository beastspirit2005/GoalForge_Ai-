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
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session, create_tables
from app.models.user import User
from app.models.goal import Goal
from app.models.target import Target, Task, TaskAssignee
from app.models.skill import Skill, UserSkill
from app.ai.prediction_engine import (
    _days_between,
    normalize_progress_rate,
    predict_user_burnout,
    predict_goal_completion,
)
from app.ai.auto_assigner import (
    fallback_auto_assign,
    AutoAssignmentResponse,
)
from app.ai.employee_matcher import (
    score_employee_for_task,
    recommend_employees_for_task,
)


def test_days_between_datetime_and_iso():
    """Verify that _days_between handles datetime objects, ISO strings, and standard date strings without crashing."""
    # 1. Future datetime object
    future_dt = datetime.now(timezone.utc) + timedelta(days=5, hours=2)
    days_future = _days_between(future_dt)
    assert days_future in (4, 5)

    # 2. Past datetime object
    past_dt = datetime.now(timezone.utc) - timedelta(days=3, hours=1)
    days_past = _days_between(past_dt)
    assert days_past in (-3, -4)

    # 3. ISO format string with Z
    iso_future = (datetime.now(timezone.utc) + timedelta(days=10)).strftime("%Y-%m-%dT%H:%M:%SZ")
    days_iso = _days_between(iso_future)
    assert days_iso in (9, 10)

    # 4. Standard YYYY-MM-DD
    std_future = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d")
    days_std = _days_between(std_future)
    assert days_std in (6, 7)

    # 5. None
    assert _days_between(None) is None


def test_normalize_progress_rate_edge_cases():
    """Verify completion boundary conditions and division guards in normalize_progress_rate."""
    # 1. Fully completed goal (actual >= 100) must always return 1.0
    assert normalize_progress_rate(actual=100.0, expected=0.0, is_overdue=False) == 1.0
    assert normalize_progress_rate(actual=105.0, expected=50.0, is_overdue=True) == 1.0

    # 2. Incomplete goal with expected <= 0 returns 0.0 (prevents division by zero)
    assert normalize_progress_rate(actual=40.0, expected=0.0, is_overdue=False) == 0.0

    # 3. Overdue penalty applied to in-progress task
    score = normalize_progress_rate(actual=50.0, expected=100.0, is_overdue=True)
    # 50/100 * 0.6 = 0.3
    assert score == pytest.approx(0.3)


def test_auto_assignment_explainability():
    """Verify that fallback_auto_assign returns structured explainability metadata and ranks by skill match."""
    task_data = {
        "title": "Build AI Dashboard",
        "description": "Next.js and FastAPI interface",
        "required_skills": "Python, React",
    }
    available_users = [
        {
            "id": 101,
            "name": "Bob NoSkills",
            "skills": [{"name": "Java", "proficiency": 90}],
            "active_tasks": 0,
        },
        {
            "id": 102,
            "name": "Alice Expert",
            "skills": [
                {"name": "Python", "proficiency": 95},
                {"name": "React", "proficiency": 85},
            ],
            "active_tasks": 1,
        },
        {
            "id": 103,
            "name": "Charlie Partial",
            "skills": [{"name": "Python", "proficiency": 70}],
            "active_tasks": 0,
        },
    ]

    result = fallback_auto_assign(task_data, available_users)

    # Validate against AutoAssignmentResponse Pydantic schema
    validated = AutoAssignmentResponse.model_validate(result)
    assert validated.assigned_user_id == 102
    assert validated.assigned_user_ids == [102]
    assert "Alice Expert" in validated.reason

    # Verify explainable fields
    assert result["matched_skills"] is not None
    assert len(result["matched_skills"]) == 2  # Python and React matched
    assert result["workload_score"] > 0.0
    assert result["alternatives"] is not None
    assert len(result["alternatives"]) >= 1
    # Charlie should be alternative #1 because he has Python, whereas Bob has none
    assert result["alternatives"][0]["user_id"] == 103


@pytest.mark.asyncio
async def test_predict_user_burnout_none_risk_and_datetime():
    """Verify that predict_user_burnout and predict_goal_completion safely handle Goal with risk=None and datetime deadline."""
    async with async_session() as db:
        await db.execute(delete(User).where(User.email == "burnout_test_user@example.com"))
        await db.commit()

        user = User(
            name="Burnout Test User",
            email="burnout_test_user@example.com",
            password_hash="x",
            role="employee",
            is_active=True,
            is_approved=True,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

        # Create goal with risk=None and real datetime deadline
        goal = Goal(
            user_id=user.id,
            title="Goal with None Risk",
            status="active",
            progress=45.0,
            weightage=20.0,
            risk=None,  # Specifically tests safe .lower() handling
            deadline=datetime.now(timezone.utc) + timedelta(days=14),
        )
        db.add(goal)
        await db.commit()
        await db.refresh(goal)

        # 1. predict_user_burnout should execute cleanly without AttributeError
        burnout = await predict_user_burnout(db, user.id)
        assert "burnout_risk" in burnout
        assert "level" in burnout
        assert "recommendation" in burnout

        # 2. predict_goal_completion should execute cleanly with datetime deadline
        completion = await predict_goal_completion(db, goal.id)
        assert "completion_probability" in completion
        assert completion["days_remaining"] in (13, 14)


@pytest.mark.asyncio
async def test_employee_matcher_multi_assignee_awareness():
    """Verify that score_employee_for_task accurately accounts for multi-assignee tasks in availability scoring."""
    async with async_session() as db:
        await db.execute(delete(User).where(User.email.in_(["matcher_candidate@example.com", "matcher_mgr@example.com"])))
        await db.commit()

        # Create candidate
        emp = User(
            name="Matcher Candidate",
            email="matcher_candidate@example.com",
            password_hash="x",
            role="employee",
            is_active=True,
            is_approved=True,
        )
        mgr = User(
            name="Matcher Manager",
            email="matcher_mgr@example.com",
            password_hash="x",
            role="manager",
            is_active=True,
            is_approved=True,
        )
        db.add_all([emp, mgr])
        await db.commit()
        await db.refresh(emp)
        await db.refresh(mgr)

        target = Target(title="Matcher Target", manager_id=mgr.id)
        db.add(target)
        await db.commit()
        await db.refresh(target)

        # Create 3 tasks where candidate is only in TaskAssignee (not assigned_to)
        for i in range(3):
            t = Task(target_id=target.id, title=f"Multi Task {i}", assigned_to=None, status="active")
            db.add(t)
            await db.commit()
            await db.refresh(t)
            ta = TaskAssignee(task_id=t.id, user_id=emp.id)
            db.add(ta)

        await db.commit()

        # Score employee: active_tasks must be 3 (not 0)
        score_res = await score_employee_for_task(db, emp, required_skills=[])
        assert score_res["active_tasks"] == 3
        # Availability should be 1.0 - (3/5) = 0.40 -> 40.0%
        assert score_res["factors"]["availability"] == pytest.approx(40.0)


if __name__ == "__main__":
    async def run_all():
        print("Running Phase B AI Intelligence Test Suite...")
        await create_tables()

        test_days_between_datetime_and_iso()
        print(" [PASS] test_days_between_datetime_and_iso")

        test_normalize_progress_rate_edge_cases()
        print(" [PASS] test_normalize_progress_rate_edge_cases")

        test_auto_assignment_explainability()
        print(" [PASS] test_auto_assignment_explainability")

        await test_predict_user_burnout_none_risk_and_datetime()
        print(" [PASS] test_predict_user_burnout_none_risk_and_datetime")

        await test_employee_matcher_multi_assignee_awareness()
        print(" [PASS] test_employee_matcher_multi_assignee_awareness")

        print("\nALL PHASE B AI INTELLIGENCE TESTS PASSED SUCCESSFULLY!")

    asyncio.run(run_all())
