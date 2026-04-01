"""Seed data for do.it development."""
from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

from passlib.context import CryptContext

from backend.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def seed():
    from motor.motor_asyncio import AsyncIOMotorClient

    client = AsyncIOMotorClient(settings.MONGO_URL)
    db = client[settings.DB_NAME]

    # Clear existing data
    for col in ["users", "projects", "issues", "comments"]:
        await db[col].delete_many({})

    now = datetime.now(timezone.utc).isoformat()
    user_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    user5_id = str(uuid.uuid4())

    # Create users with team assignments
    users = [
        {
            "user_id": user_id,
            "email": "alex@doit.io",
            "name": "Alex Morgan",
            "password_hash": pwd_context.hash("password123"),
            "auth_type": "email",
            "role": "ADMIN",
            "roles": ["ADMIN"],
            "team": "PRODUCT",
            "picture": None,
            "created_at": now,
        },
        {
            "user_id": user2_id,
            "email": "jordan@doit.io",
            "name": "Jordan Lee",
            "password_hash": pwd_context.hash("password123"),
            "auth_type": "email",
            "role": "MEMBER",
            "roles": ["MEMBER"],
            "team": "DESIGN",
            "picture": None,
            "created_at": now,
        },
        {
            "user_id": user3_id,
            "email": "sam@doit.io",
            "name": "Sam Chen",
            "password_hash": pwd_context.hash("password123"),
            "auth_type": "email",
            "role": "MEMBER",
            "roles": ["MEMBER"],
            "team": "FRONTEND",
            "picture": None,
            "created_at": now,
        },
        {
            "user_id": user4_id,
            "email": "taylor@doit.io",
            "name": "Taylor Park",
            "password_hash": pwd_context.hash("password123"),
            "auth_type": "email",
            "role": "MEMBER",
            "roles": ["MEMBER"],
            "team": "BACKEND",
            "picture": None,
            "created_at": now,
        },
        {
            "user_id": user5_id,
            "email": "riley@doit.io",
            "name": "Riley Quinn",
            "password_hash": pwd_context.hash("password123"),
            "auth_type": "email",
            "role": "MEMBER",
            "roles": ["MEMBER"],
            "team": "QA",
            "picture": None,
            "created_at": now,
        },
    ]
    await db["users"].insert_many(users)

    # Create projects
    proj1_id = str(uuid.uuid4())
    proj2_id = str(uuid.uuid4())

    projects = [
        {
            "project_id": proj1_id,
            "name": "Mobile App Redesign",
            "key": "MAR",
            "description": "Complete redesign of the mobile application with new UI/UX patterns",
            "owner_id": user_id,
            "issue_counter": 0,
            "created_at": now,
            "updated_at": now,
        },
        {
            "project_id": proj2_id,
            "name": "API Platform",
            "key": "AP",
            "description": "Build a scalable REST API platform with developer documentation",
            "owner_id": user_id,
            "issue_counter": 0,
            "created_at": now,
            "updated_at": now,
        },
    ]
    await db["projects"].insert_many(projects)

    # Helper to generate issue keys
    counters = {"MAR": 0, "AP": 0}

    def next_key(prefix: str) -> str:
        counters[prefix] += 1
        return f"{prefix}-{counters[prefix]}"

    # Create issues for MAR project
    init1_id = str(uuid.uuid4())
    design1_id = str(uuid.uuid4())
    fe1_id = str(uuid.uuid4())
    be1_id = str(uuid.uuid4())
    qa1_id = str(uuid.uuid4())

    init2_id = str(uuid.uuid4())
    design2_id = str(uuid.uuid4())
    fe2_id = str(uuid.uuid4())
    be2_id = str(uuid.uuid4())
    qa2_id = str(uuid.uuid4())

    bug1_id = str(uuid.uuid4())
    bug2_id = str(uuid.uuid4())
    bug3_id = str(uuid.uuid4())

    mar_issues = [
        # Initiative 1: User Authentication Overhaul
        {
            "issue_id": init1_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "INITIATIVE", "title": "User Authentication Overhaul",
            "description": "Redesign the authentication flow with biometric login, SSO support, and improved security measures.",
            "status": "in_progress", "priority": "critical",
            "assignee_id": user_id, "reporter_id": user_id,
            "due_date": "2026-04-15", "release_date": "2026-05-01",
            "parent_issue_id": None, "child_issue_ids": [design1_id, fe1_id, be1_id, qa1_id],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": design1_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "DESIGN", "title": "[Design] User Authentication Overhaul",
            "description": "Design biometric login screens, SSO flow, and security UI components.",
            "status": "done", "priority": "critical",
            "assignee_id": user2_id, "reporter_id": user_id,
            "due_date": "2026-03-20", "release_date": "2026-05-01",
            "parent_issue_id": init1_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": fe1_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "FRONTEND", "title": "[Frontend] User Authentication Overhaul",
            "description": "Implement biometric login UI, SSO redirect flows, error handling.",
            "status": "in_progress", "priority": "critical",
            "assignee_id": user3_id, "reporter_id": user_id,
            "due_date": "2026-04-01", "release_date": "2026-05-01",
            "parent_issue_id": init1_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": be1_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "BACKEND", "title": "[Backend] User Authentication Overhaul",
            "description": "Build auth microservice with JWT, OAuth2, biometric token validation.",
            "status": "backlog", "priority": "critical",
            "assignee_id": user4_id, "reporter_id": user_id,
            "due_date": "2026-04-10", "release_date": "2026-05-01",
            "parent_issue_id": init1_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": qa1_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "QA", "title": "[QA] User Authentication Overhaul",
            "description": "End-to-end testing of auth flows including edge cases.",
            "status": "backlog", "priority": "high",
            "assignee_id": user5_id, "reporter_id": user_id,
            "due_date": None, "release_date": "2026-05-01",
            "parent_issue_id": init1_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        # Initiative 2: Dashboard Redesign
        {
            "issue_id": init2_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "INITIATIVE", "title": "Dashboard Analytics Redesign",
            "description": "New analytics dashboard with real-time metrics, charts, and export functionality.",
            "status": "backlog", "priority": "high",
            "assignee_id": user2_id, "reporter_id": user_id,
            "due_date": "2026-05-15", "release_date": "2026-06-01",
            "parent_issue_id": None, "child_issue_ids": [design2_id, fe2_id, be2_id, qa2_id],
            "order": 1, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": design2_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "DESIGN", "title": "[Design] Dashboard Analytics Redesign",
            "description": "Design dashboard layout with chart components and data visualization.",
            "status": "in_progress", "priority": "high",
            "assignee_id": user2_id, "reporter_id": user_id,
            "due_date": "2026-04-01", "release_date": "2026-06-01",
            "parent_issue_id": init2_id, "child_issue_ids": [],
            "order": 1, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": fe2_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "FRONTEND", "title": "[Frontend] Dashboard Analytics Redesign",
            "description": "Build chart components, real-time data integration, responsive layout.",
            "status": "backlog", "priority": "high",
            "assignee_id": user3_id, "reporter_id": user_id,
            "due_date": "2026-04-20", "release_date": "2026-06-01",
            "parent_issue_id": init2_id, "child_issue_ids": [],
            "order": 1, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": be2_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "BACKEND", "title": "[Backend] Dashboard Analytics Redesign",
            "description": "API endpoints for analytics data, aggregation pipelines, caching.",
            "status": "backlog", "priority": "medium",
            "assignee_id": user4_id, "reporter_id": user_id,
            "due_date": None, "release_date": "2026-06-01",
            "parent_issue_id": init2_id, "child_issue_ids": [],
            "order": 1, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": qa2_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "QA", "title": "[QA] Dashboard Analytics Redesign",
            "description": "Test data accuracy, chart rendering, and export functionality.",
            "status": "backlog", "priority": "medium",
            "assignee_id": user5_id, "reporter_id": user_id,
            "due_date": None, "release_date": "2026-06-01",
            "parent_issue_id": init2_id, "child_issue_ids": [],
            "order": 1, "created_at": now, "updated_at": now,
        },
        # Bugs
        {
            "issue_id": bug1_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "BUG", "title": "Login form crashes on empty submit",
            "description": "App crashes when user submits the login form without entering credentials.",
            "status": "in_progress", "priority": "critical",
            "assignee_id": user3_id, "reporter_id": user2_id,
            "due_date": "2026-03-25", "release_date": None,
            "parent_issue_id": None, "child_issue_ids": [],
            "environment": "PROD",
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": bug2_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "BUG", "title": "Profile image not loading on slow connections",
            "description": "Avatar images fail to load when network is throttled to 3G speeds.",
            "status": "backlog", "priority": "medium",
            "assignee_id": None, "reporter_id": user_id,
            "due_date": None, "release_date": None,
            "parent_issue_id": None, "child_issue_ids": [],
            "environment": "DEV",
            "order": 1, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": bug3_id, "project_id": proj1_id, "issue_key": next_key("MAR"),
            "issue_type": "BUG", "title": "Notification badge count incorrect after dismiss",
            "description": "Badge shows wrong number after dismissing a notification.",
            "status": "review", "priority": "low",
            "assignee_id": user2_id, "reporter_id": user_id,
            "due_date": None, "release_date": None,
            "parent_issue_id": None, "child_issue_ids": [],
            "environment": "EPH",
            "order": 2, "created_at": now, "updated_at": now,
        },
    ]
    await db["issues"].insert_many(mar_issues)

    # Create issues for AP project
    ap_init_id = str(uuid.uuid4())
    ap_design_id = str(uuid.uuid4())
    ap_fe_id = str(uuid.uuid4())
    ap_be_id = str(uuid.uuid4())
    ap_qa_id = str(uuid.uuid4())
    ap_bug_id = str(uuid.uuid4())

    ap_issues = [
        {
            "issue_id": ap_init_id, "project_id": proj2_id, "issue_key": next_key("AP"),
            "issue_type": "INITIATIVE", "title": "Rate Limiting & Throttling",
            "description": "Implement API rate limiting with configurable tiers per client.",
            "status": "in_progress", "priority": "high",
            "assignee_id": user_id, "reporter_id": user_id,
            "due_date": "2026-04-01", "release_date": "2026-04-15",
            "parent_issue_id": None, "child_issue_ids": [ap_design_id, ap_fe_id, ap_be_id, ap_qa_id],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": ap_design_id, "project_id": proj2_id, "issue_key": next_key("AP"),
            "issue_type": "DESIGN", "title": "[Design] Rate Limiting Dashboard",
            "description": "Design rate limit monitoring dashboard and configuration UI.",
            "status": "done", "priority": "high",
            "assignee_id": user2_id, "reporter_id": user_id,
            "due_date": "2026-03-15", "release_date": "2026-04-15",
            "parent_issue_id": ap_init_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": ap_fe_id, "project_id": proj2_id, "issue_key": next_key("AP"),
            "issue_type": "FRONTEND", "title": "[Frontend] Rate Limit Config UI",
            "description": "Build rate limit configuration panels and usage graphs.",
            "status": "in_progress", "priority": "high",
            "assignee_id": user3_id, "reporter_id": user_id,
            "due_date": "2026-03-28", "release_date": "2026-04-15",
            "parent_issue_id": ap_init_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": ap_be_id, "project_id": proj2_id, "issue_key": next_key("AP"),
            "issue_type": "BACKEND", "title": "[Backend] Rate Limiting Middleware",
            "description": "Implement sliding window rate limiter with Redis backend.",
            "status": "review", "priority": "high",
            "assignee_id": user4_id, "reporter_id": user_id,
            "due_date": "2026-03-25", "release_date": "2026-04-15",
            "parent_issue_id": ap_init_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": ap_qa_id, "project_id": proj2_id, "issue_key": next_key("AP"),
            "issue_type": "QA", "title": "[QA] Rate Limiting Tests",
            "description": "Load testing and edge case validation for rate limiting.",
            "status": "backlog", "priority": "medium",
            "assignee_id": user5_id, "reporter_id": user_id,
            "due_date": None, "release_date": "2026-04-15",
            "parent_issue_id": ap_init_id, "child_issue_ids": [],
            "order": 0, "created_at": now, "updated_at": now,
        },
        {
            "issue_id": ap_bug_id, "project_id": proj2_id, "issue_key": next_key("AP"),
            "issue_type": "BUG", "title": "API returns 500 on malformed JSON body",
            "description": "Sending malformed JSON to any endpoint returns 500 instead of 400.",
            "status": "backlog", "priority": "high",
            "assignee_id": user4_id, "reporter_id": user2_id,
            "due_date": "2026-03-30", "release_date": None,
            "parent_issue_id": None, "child_issue_ids": [],
            "environment": "PROD",
            "order": 0, "created_at": now, "updated_at": now,
        },
    ]
    await db["issues"].insert_many(ap_issues)

    # Update project counters
    await db["projects"].update_one(
        {"project_id": proj1_id}, {"$set": {"issue_counter": counters["MAR"]}}
    )
    await db["projects"].update_one(
        {"project_id": proj2_id}, {"$set": {"issue_counter": counters["AP"]}}
    )

    # Create comments
    comments = [
        {
            "comment_id": str(uuid.uuid4()),
            "issue_id": init1_id,
            "user_id": user_id,
            "user_name": "Alex Morgan",
            "content": "We should prioritize the biometric login flow. The SSO can be phase 2.",
            "created_at": now,
        },
        {
            "comment_id": str(uuid.uuid4()),
            "issue_id": init1_id,
            "user_id": user2_id,
            "user_name": "Jordan Lee",
            "content": "Agreed. I'll start on the design mockups for biometric screens first.",
            "created_at": now,
        },
        {
            "comment_id": str(uuid.uuid4()),
            "issue_id": bug1_id,
            "user_id": user2_id,
            "user_name": "Jordan Lee",
            "content": "Reproduced on both iOS and Android. The form validation is missing null checks.",
            "created_at": now,
        },
    ]
    await db["comments"].insert_many(comments)

    client.close()
    print("Seed data created successfully!")
    print("  Users: alex@doit.io (PRODUCT), jordan@doit.io (DESIGN),")
    print("         sam@doit.io (FRONTEND), taylor@doit.io (BACKEND), riley@doit.io (QA)")
    print("  Password: password123 (all users)")
    print("  Projects: 2 (MAR, AP)")
    print(f"  Issues: {len(mar_issues) + len(ap_issues)}")
    print(f"  Comments: {len(comments)}")


if __name__ == "__main__":
    asyncio.run(seed())
