"""Data access layer for projects."""
from __future__ import annotations

import backend.database as db


async def create_project(doc: dict) -> None:
    await db.get_projects_collection().insert_one(doc)


async def get_project_by_id(project_id: str) -> dict | None:
    return await db.get_projects_collection().find_one(
        {"project_id": project_id}, {"_id": 0}
    )


async def get_project_by_key(key: str) -> dict | None:
    return await db.get_projects_collection().find_one(
        {"key": key}, {"_id": 0}
    )


async def list_projects(limit: int = 200) -> list[dict]:
    """Return all projects (shared workspace), capped at limit."""
    cursor = db.get_projects_collection().find(
        {}, {"_id": 0}
    ).sort("created_at", -1)
    return await cursor.to_list(length=limit)


async def update_project(project_id: str, updates: dict) -> None:
    await db.get_projects_collection().update_one(
        {"project_id": project_id}, {"$set": updates}
    )


async def delete_project(project_id: str) -> None:
    await db.get_projects_collection().delete_one({"project_id": project_id})


async def increment_issue_counter(project_id: str) -> int:
    """Atomically increment and return the new issue counter value."""
    result = await db.get_projects_collection().find_one_and_update(
        {"project_id": project_id},
        {"$inc": {"issue_counter": 1}},
        return_document=True,
        projection={"_id": 0, "issue_counter": 1},
    )
    return result["issue_counter"]
