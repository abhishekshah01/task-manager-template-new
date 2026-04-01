"""MongoDB collection accessors and startup index definitions for do.it."""
from __future__ import annotations

from typing import Optional

from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING

from backend.config import settings

_client: Optional[AsyncIOMotorClient] = None


def _get_db():
    """Return the Motor database object, lazily creating the client."""
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(settings.MONGO_URL)
    return _client[settings.DB_NAME]


def get_users_collection():
    return _get_db()["users"]


def get_projects_collection():
    return _get_db()["projects"]


def get_issues_collection():
    return _get_db()["issues"]


def get_comments_collection():
    return _get_db()["comments"]


def get_settings_collection():
    return _get_db()["settings"]


async def ensure_indexes() -> None:
    """Create all required indexes. Idempotent."""
    # Users
    await get_users_collection().create_index("email", unique=True)
    await get_users_collection().create_index("user_id", unique=True)

    # Projects
    await get_projects_collection().create_index("project_id", unique=True)
    await get_projects_collection().create_index("key", unique=True)
    await get_projects_collection().create_index("owner_id")

    # Issues
    await get_issues_collection().create_index("issue_id", unique=True)
    await get_issues_collection().create_index("issue_key", unique=True)
    await get_issues_collection().create_index("project_id")
    await get_issues_collection().create_index([("project_id", ASCENDING), ("issue_type", ASCENDING)])
    await get_issues_collection().create_index([("project_id", ASCENDING), ("status", ASCENDING)])
    await get_issues_collection().create_index("parent_issue_id")

    # Comments
    await get_comments_collection().create_index("comment_id", unique=True)
    await get_comments_collection().create_index([("issue_id", ASCENDING), ("created_at", ASCENDING)])
    await get_comments_collection().create_index("issue_id")
    await get_comments_collection().create_index("project_id")

    # Settings
    await get_settings_collection().create_index(
        [("setting_type", ASCENDING), ("user_id", ASCENDING)],
        unique=True,
    )
