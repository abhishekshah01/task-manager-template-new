"""Data access layer for comments."""
from __future__ import annotations

import backend.database as db


async def create_comment(doc: dict) -> None:
    await db.get_comments_collection().insert_one(doc)


async def list_comments_by_issue(issue_id: str) -> list[dict]:
    cursor = db.get_comments_collection().find(
        {"issue_id": issue_id}, {"_id": 0}
    ).sort("created_at", 1)
    return await cursor.to_list(length=500)


async def delete_comments_by_issue(issue_id: str) -> None:
    await db.get_comments_collection().delete_many({"issue_id": issue_id})


async def delete_comments_by_project(project_id: str) -> None:
    """Delete all comments for all issues in a project."""
    docs = await db.get_issues_collection().find(
        {"project_id": project_id}, {"issue_id": 1, "_id": 0}
    ).to_list(length=5000)
    issue_ids = [d["issue_id"] for d in docs if "issue_id" in d]
    if issue_ids:
        await db.get_comments_collection().delete_many(
            {"issue_id": {"$in": issue_ids}}
        )
