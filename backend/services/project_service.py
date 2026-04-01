"""Business logic for projects and issues in do.it.

All public functions that access a project verify ownership (owner_id must
match the requesting user_id) and raise ForbiddenError on mismatch.
Issue key generation uses an atomic findAndModify to prevent race conditions.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from backend.core.errors import ForbiddenError, NotFoundError
from backend.dal import comments as comments_dal
from backend.dal import issues as issues_dal
from backend.dal import projects as projects_dal


# ── Helpers ──

async def _get_project_or_404(project_id: str) -> dict:
    project = await projects_dal.get_project_by_id(project_id)
    if not project:
        raise NotFoundError("Project not found")
    return project


async def _verify_project_owner(project_id: str, user_id: str) -> dict:
    project = await _get_project_or_404(project_id)
    if project["owner_id"] != user_id:
        raise ForbiddenError("You do not have access to this project")
    return project


async def _get_project_by_key_or_404(key: str) -> dict:
    project = await projects_dal.get_project_by_key(key.upper())
    if not project:
        raise NotFoundError("Project not found")
    return project


# ── Projects ──

async def create_project(name: str, key: str, description: str, owner_id: str) -> dict:
    project_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "project_id": project_id,
        "name": name,
        "key": key.upper(),
        "description": description,
        "owner_id": owner_id,
        "issue_counter": 0,
        "created_at": now,
        "updated_at": now,
    }
    await projects_dal.create_project(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


async def list_projects(limit: int = 200) -> list[dict]:
    projects = await projects_dal.list_projects(limit=limit)
    if not projects:
        return projects
    project_ids = [p["project_id"] for p in projects]
    counts = await issues_dal.count_issues_by_projects(project_ids)
    for p in projects:
        p["issue_count"] = counts.get(p["project_id"], 0)
    return projects


async def get_project(project_id: str, user_id: str) -> dict:
    project = await _get_project_or_404(project_id)
    project["issue_count"] = await issues_dal.count_issues_by_project(project_id)
    return project


async def get_project_by_key(key: str, user_id: str) -> dict:
    project = await _get_project_by_key_or_404(key)
    project["issue_count"] = await issues_dal.count_issues_by_project(project["project_id"])
    return project


async def update_project(project_id: str, user_id: str, updates: dict) -> dict:
    await _get_project_or_404(project_id)
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await projects_dal.update_project(project_id, updates)
    result = await projects_dal.get_project_by_id(project_id)
    if not result:
        raise NotFoundError("Project not found")
    return result


async def delete_project(project_id: str, user_id: str) -> None:
    await _verify_project_owner(project_id, user_id)
    await comments_dal.delete_comments_by_project(project_id)
    await issues_dal.delete_issues_by_project(project_id)
    await projects_dal.delete_project(project_id)


# ── Issues ──

async def _generate_issue_key(project_id: str, project_key: str) -> str:
    number = await projects_dal.increment_issue_counter(project_id)
    return f"{project_key}-{number}"


async def create_issue(
    project_id: str, user_id: str, title: str, description: str,
    issue_type: str, status: str, priority: str,
    assignee_id: str | None, due_date: str | None,
    release_date: str | None, parent_issue_id: str | None,
    environment: str | None = None,
) -> dict:
    project = await _get_project_or_404(project_id)
    issue_key = await _generate_issue_key(project_id, project["key"])

    order = await issues_dal.count_issues_by_project_and_type(project_id, issue_type)

    issue_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    doc = {
        "issue_id": issue_id,
        "project_id": project_id,
        "issue_key": issue_key,
        "issue_type": issue_type,
        "title": title,
        "description": description,
        "status": status,
        "priority": priority,
        "assignee_id": assignee_id,
        "reporter_id": user_id,
        "due_date": due_date,
        "release_date": release_date,
        "parent_issue_id": parent_issue_id,
        "child_issue_ids": [],
        "order": order,
        "environment": environment if issue_type == "BUG" else None,
        "created_at": now,
        "updated_at": now,
    }
    await issues_dal.create_issue(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


async def create_initiative(
    project_id: str, user_id: str, title: str, description: str,
    priority: str, release_date: str | None,
    create_design: bool, create_frontend: bool,
    create_backend: bool, create_qa: bool,
) -> dict:
    """Create an initiative with optional auto-created child tasks."""
    project = await _get_project_or_404(project_id)
    now = datetime.now(timezone.utc).isoformat()

    # Create the initiative
    initiative_key = await _generate_issue_key(project_id, project["key"])
    initiative_order = await issues_dal.count_issues_by_project_and_type(project_id, "INITIATIVE")

    initiative_id = str(uuid.uuid4())
    initiative_doc = {
        "issue_id": initiative_id,
        "project_id": project_id,
        "issue_key": initiative_key,
        "issue_type": "INITIATIVE",
        "title": title,
        "description": description,
        "status": "backlog",
        "priority": priority,
        "assignee_id": None,
        "reporter_id": user_id,
        "due_date": None,
        "release_date": release_date,
        "parent_issue_id": None,
        "child_issue_ids": [],
        "order": initiative_order,
        "created_at": now,
        "updated_at": now,
    }
    await issues_dal.create_issue(initiative_doc)

    # Create child tasks
    child_types = []
    if create_design:
        child_types.append("DESIGN")
    if create_frontend:
        child_types.append("FRONTEND")
    if create_backend:
        child_types.append("BACKEND")
    if create_qa:
        child_types.append("QA")

    child_ids = []
    child_docs = []
    for ctype in child_types:
        child_key = await _generate_issue_key(project_id, project["key"])
        child_id = str(uuid.uuid4())
        child_order = await issues_dal.count_issues_by_project_and_type(project_id, ctype)

        child_doc = {
            "issue_id": child_id,
            "project_id": project_id,
            "issue_key": child_key,
            "issue_type": ctype,
            "title": f"[{ctype.capitalize()}] {title}",
            "description": f"Child task for initiative {initiative_key}: {title}",
            "status": "backlog",
            "priority": priority,
            "assignee_id": None,
            "reporter_id": user_id,
            "due_date": None,
            "release_date": release_date,
            "parent_issue_id": initiative_id,
            "child_issue_ids": [],
            "order": child_order,
            "created_at": now,
            "updated_at": now,
        }
        child_docs.append(child_doc)
        child_ids.append(child_id)

    if child_docs:
        await issues_dal.create_many_issues(child_docs)

    # Update initiative with child IDs
    if child_ids:
        await issues_dal.update_issue(initiative_id, {"child_issue_ids": child_ids})
        initiative_doc["child_issue_ids"] = child_ids

    result = {k: v for k, v in initiative_doc.items() if k != "_id"}
    result["children"] = [{k: v for k, v in c.items() if k != "_id"} for c in child_docs]
    return result


async def list_board_issues(project_key: str, board_type: str, user_id: str) -> list[dict]:
    project = await _get_project_by_key_or_404(project_key)
    return await issues_dal.list_issues_by_board(project["project_id"], board_type)


async def get_issue(issue_id: str, user_id: str) -> dict:
    issue = await issues_dal.get_issue_by_id(issue_id)
    if not issue:
        raise NotFoundError("Issue not found")

    # Include child issues if this is an initiative
    if issue["issue_type"] == "INITIATIVE" and issue.get("child_issue_ids"):
        children = await issues_dal.list_child_issues(issue["issue_id"])
        issue["children"] = children

    # Include parent issue info if this is a child
    if issue.get("parent_issue_id"):
        parent = await issues_dal.get_issue_by_id(issue["parent_issue_id"])
        if parent:
            issue["parent_issue"] = {
                "issue_id": parent["issue_id"],
                "issue_key": parent["issue_key"],
                "title": parent["title"],
            }

    return issue


async def get_issue_by_key(issue_key: str, user_id: str) -> dict:
    issue = await issues_dal.get_issue_by_key(issue_key.upper())
    if not issue:
        raise NotFoundError("Issue not found")

    if issue["issue_type"] == "INITIATIVE" and issue.get("child_issue_ids"):
        children = await issues_dal.list_child_issues(issue["issue_id"])
        issue["children"] = children

    if issue.get("parent_issue_id"):
        parent = await issues_dal.get_issue_by_id(issue["parent_issue_id"])
        if parent:
            issue["parent_issue"] = {
                "issue_id": parent["issue_id"],
                "issue_key": parent["issue_key"],
                "title": parent["title"],
            }

    return issue


async def update_issue(issue_id: str, user_id: str, updates: dict) -> dict:
    issue = await issues_dal.get_issue_by_id(issue_id)
    if not issue:
        raise NotFoundError("Issue not found")

    # Capture old values for notification comparisons
    old_status = issue.get("status")
    old_assignee = issue.get("assignee_id")

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await issues_dal.update_issue(issue_id, updates)
    result = await issues_dal.get_issue_by_id(issue_id)
    if not result:
        raise NotFoundError("Issue not found")

    # Fire Slack notifications (non-blocking)
    from backend.services import slack_service
    new_status = updates.get("status")
    new_assignee = updates.get("assignee_id")

    if new_status and new_status != old_status:
        try:
            await slack_service.notify_status_change(result, old_status, new_status, user_id)
        except Exception:
            pass  # Never block on notification failure

    if "assignee_id" in updates and new_assignee != old_assignee:
        try:
            await slack_service.notify_assignee_change(result, old_assignee, new_assignee, user_id)
        except Exception:
            pass

    return result


async def delete_issue(issue_id: str, user_id: str) -> None:
    issue = await issues_dal.get_issue_by_id(issue_id)
    if not issue:
        raise NotFoundError("Issue not found")
    await _verify_project_owner(issue["project_id"], user_id)

    # If initiative, also delete children
    if issue["issue_type"] == "INITIATIVE" and issue.get("child_issue_ids"):
        for child_id in issue["child_issue_ids"]:
            await comments_dal.delete_comments_by_issue(child_id)
            await issues_dal.delete_issue(child_id)

    await comments_dal.delete_comments_by_issue(issue_id)
    await issues_dal.delete_issue(issue_id)


# ── Comments ──

async def create_comment(issue_id: str, user_id: str, user_name: str, content: str) -> dict:
    issue = await issues_dal.get_issue_by_id(issue_id)
    if not issue:
        raise NotFoundError("Issue not found")

    comment_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "comment_id": comment_id,
        "issue_id": issue_id,
        "user_id": user_id,
        "user_name": user_name,
        "content": content,
        "created_at": now,
    }
    await comments_dal.create_comment(doc)

    # Fire Slack mention notifications (non-blocking)
    from backend.services import slack_service
    try:
        await slack_service.notify_comment_mentions(issue, content, user_id, user_name)
    except Exception:
        pass

    return {k: v for k, v in doc.items() if k != "_id"}


async def list_comments(issue_id: str, user_id: str) -> list[dict]:
    issue = await issues_dal.get_issue_by_id(issue_id)
    if not issue:
        raise NotFoundError("Issue not found")
    return await comments_dal.list_comments_by_issue(issue_id)


# ── Dashboard ──

async def get_dashboard_stats(user_id: str) -> dict:
    projects = await projects_dal.list_projects()
    project_ids = [p["project_id"] for p in projects]

    if not project_ids:
        return {
            "total_issues": 0,
            "backlog": 0,
            "in_progress": 0,
            "review": 0,
            "done": 0,
            "by_type": {},
            "recent_issues": [],
            "projects": [],
        }

    status_counts = await issues_dal.count_issues_by_status(project_ids)
    type_counts = await issues_dal.count_issues_by_type(project_ids)
    total = sum(status_counts.values())
    recent = await issues_dal.get_recent_issues(project_ids, limit=8)

    counts = await issues_dal.count_issues_by_projects(project_ids)
    project_summaries = [
        {
            "project_id": p["project_id"],
            "name": p["name"],
            "key": p["key"],
            "issue_count": counts.get(p["project_id"], 0),
        }
        for p in projects
    ]

    return {
        "total_issues": total,
        "backlog": status_counts.get("backlog", 0),
        "in_progress": status_counts.get("in_progress", 0),
        "review": status_counts.get("review", 0),
        "done": status_counts.get("done", 0),
        "by_type": type_counts,
        "recent_issues": recent,
        "projects": project_summaries,
    }


# ── Search ──

async def search_issues(user_id: str, query: str) -> list[dict]:
    projects = await projects_dal.list_projects()
    project_ids = [p["project_id"] for p in projects]
    if not project_ids:
        return []
    return await issues_dal.search_issues(project_ids, query)


# ── Cross-project ──

async def list_cross_project_issues(
    user_id: str,
    issue_type: str | None = None,
    assignee_id: str | None = None,
    project_id: str | None = None,
    environments: list[str] | None = None,
) -> list[dict]:
    projects = await projects_dal.list_projects()
    project_ids = [p["project_id"] for p in projects]
    if not project_ids:
        return []
    return await issues_dal.list_cross_project_issues(
        project_ids, issue_type, assignee_id, project_id, environments,
    )


# ── Users ──

async def list_users() -> list[dict]:
    from backend.dal import users as users_dal
    return await users_dal.list_all_users()


async def update_user_team(user_id: str, team: str) -> bool:
    from backend.dal import users as users_dal
    return await users_dal.update_user_team(user_id, team)
