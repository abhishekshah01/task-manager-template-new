"""Data access layer for issues."""
from __future__ import annotations

import backend.database as db


async def create_issue(doc: dict) -> None:
    await db.get_issues_collection().insert_one(doc)


async def create_many_issues(docs: list[dict]) -> None:
    if docs:
        await db.get_issues_collection().insert_many(docs)


async def get_issue_by_id(issue_id: str) -> dict | None:
    return await db.get_issues_collection().find_one(
        {"issue_id": issue_id}, {"_id": 0}
    )


async def get_issue_by_key(issue_key: str) -> dict | None:
    return await db.get_issues_collection().find_one(
        {"issue_key": issue_key}, {"_id": 0}
    )


async def list_issues_by_project(
    project_id: str,
    issue_type: str | None = None,
    status: str | None = None,
) -> list[dict]:
    query: dict = {"project_id": project_id}
    if issue_type:
        query["issue_type"] = issue_type
    if status:
        query["status"] = status
    cursor = db.get_issues_collection().find(query, {"_id": 0}).sort([("order", 1), ("created_at", 1)])
    return await cursor.to_list(length=1000)


async def list_issues_by_board(project_id: str, board_type: str) -> list[dict]:
    """List issues filtered by board type mapping."""
    type_map = {
        "initiatives": "INITIATIVE",
        "design": "DESIGN",
        "frontend": "FRONTEND",
        "backend": "BACKEND",
        "bugs": "BUG",
    }
    issue_type = type_map.get(board_type)
    if not issue_type:
        return []
    query = {"project_id": project_id, "issue_type": issue_type}
    cursor = db.get_issues_collection().find(query, {"_id": 0}).sort([("order", 1), ("created_at", 1)])
    issues = await cursor.to_list(length=1000)

    # For initiatives, attach child issue data in parallel
    if issue_type == "INITIATIVE":
        import asyncio
        initiatives_with_children = [
            (iss, list_child_issues(iss["issue_id"]))
            for iss in issues if iss.get("child_issue_ids")
        ]
        if initiatives_with_children:
            results = await asyncio.gather(*(task for _, task in initiatives_with_children))
            for (iss, _), children in zip(initiatives_with_children, results):
                iss["children"] = children

    return issues


async def list_child_issues(parent_issue_id: str) -> list[dict]:
    cursor = db.get_issues_collection().find(
        {"parent_issue_id": parent_issue_id}, {"_id": 0}
    ).sort("issue_type", 1)
    return await cursor.to_list(length=100)


async def update_issue(issue_id: str, updates: dict) -> None:
    await db.get_issues_collection().update_one(
        {"issue_id": issue_id}, {"$set": updates}
    )


async def delete_issue(issue_id: str) -> None:
    await db.get_issues_collection().delete_one({"issue_id": issue_id})


async def delete_issues_by_project(project_id: str) -> None:
    await db.get_issues_collection().delete_many({"project_id": project_id})


async def count_issues_by_project(project_id: str) -> int:
    return await db.get_issues_collection().count_documents({"project_id": project_id})


async def count_issues_by_projects(project_ids: list[str]) -> dict[str, int]:
    """Return {project_id: issue_count} for all given projects in a single aggregation."""
    pipeline = [
        {"$match": {"project_id": {"$in": project_ids}}},
        {"$group": {"_id": "$project_id", "count": {"$sum": 1}}},
    ]
    result: dict[str, int] = {pid: 0 for pid in project_ids}
    async for doc in db.get_issues_collection().aggregate(pipeline):
        result[doc["_id"]] = doc["count"]
    return result


async def count_issues_by_project_and_type(project_id: str, issue_type: str) -> int:
    """Return count of issues of a specific type in a project."""
    return await db.get_issues_collection().count_documents(
        {"project_id": project_id, "issue_type": issue_type}
    )


async def count_issues_by_status(project_ids: list[str]) -> dict:
    pipeline = [
        {"$match": {"project_id": {"$in": project_ids}}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ]
    result = {}
    async for doc in db.get_issues_collection().aggregate(pipeline):
        result[doc["_id"]] = doc["count"]
    return result


async def count_issues_by_type(project_ids: list[str]) -> dict:
    pipeline = [
        {"$match": {"project_id": {"$in": project_ids}}},
        {"$group": {"_id": "$issue_type", "count": {"$sum": 1}}},
    ]
    result = {}
    async for doc in db.get_issues_collection().aggregate(pipeline):
        result[doc["_id"]] = doc["count"]
    return result


async def get_recent_issues(project_ids: list[str], limit: int = 10) -> list[dict]:
    cursor = db.get_issues_collection().find(
        {"project_id": {"$in": project_ids}}, {"_id": 0}
    ).sort("created_at", -1).limit(limit)
    return await cursor.to_list(length=limit)


async def search_issues(project_ids: list[str], query: str, limit: int = 20) -> list[dict]:
    """Text search across issue titles and keys."""
    import re
    escaped = re.escape(query)
    search_filter = {
        "project_id": {"$in": project_ids},
        "$or": [
            {"title": {"$regex": escaped, "$options": "i"}},
            {"issue_key": {"$regex": escaped, "$options": "i"}},
        ],
    }
    cursor = db.get_issues_collection().find(search_filter, {"_id": 0}).limit(limit)
    return await cursor.to_list(length=limit)


async def list_cross_project_issues(
    project_ids: list[str],
    issue_type: str | None = None,
    assignee_id: str | None = None,
    project_id: str | None = None,
    environments: list[str] | None = None,
) -> list[dict]:
    """Query issues across all projects with optional filters."""
    query: dict = {"project_id": {"$in": project_ids}}
    if project_id:
        query["project_id"] = project_id
    if issue_type:
        query["issue_type"] = issue_type
    if assignee_id:
        query["assignee_id"] = assignee_id
    if environments and issue_type == "BUG":
        query["environment"] = {"$in": environments}
    cursor = db.get_issues_collection().find(query, {"_id": 0}).sort([("order", 1), ("created_at", 1)])
    issues = await cursor.to_list(length=2000)

    # Attach children for initiatives in parallel
    import asyncio
    initiatives_with_children = [
        (iss, list_child_issues(iss["issue_id"]))
        for iss in issues if iss.get("issue_type") == "INITIATIVE" and iss.get("child_issue_ids")
    ]
    if initiatives_with_children:
        results = await asyncio.gather(*(task for _, task in initiatives_with_children))
        for (iss, _), children in zip(initiatives_with_children, results):
            iss["children"] = children

    return issues
