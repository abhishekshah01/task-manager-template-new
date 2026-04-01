"""Data access layer for application settings (Slack config, user mappings)."""
from __future__ import annotations

from typing import Optional

import backend.database as db


async def get_slack_settings() -> Optional[dict]:
    """Get the Slack integration settings document."""
    return await db.get_settings_collection().find_one(
        {"setting_type": "slack"}, {"_id": 0}
    )


async def upsert_slack_settings(data: dict) -> dict:
    """Create or update Slack settings. Returns the updated doc."""
    await db.get_settings_collection().update_one(
        {"setting_type": "slack"},
        {"$set": {**data, "setting_type": "slack"}},
        upsert=True,
    )
    result = await get_slack_settings()
    return result or {}


async def get_user_slack_mappings() -> list[dict]:
    """Get all user-to-Slack-ID mappings."""
    cursor = db.get_settings_collection().find(
        {"setting_type": "user_slack_mapping"}, {"_id": 0}
    )
    return await cursor.to_list(length=500)


async def upsert_user_slack_mapping(user_id: str, slack_user_id: str, user_name: str) -> dict:
    """Create or update a user's Slack mapping."""
    doc = {
        "setting_type": "user_slack_mapping",
        "user_id": user_id,
        "slack_user_id": slack_user_id,
        "user_name": user_name,
    }
    await db.get_settings_collection().update_one(
        {"setting_type": "user_slack_mapping", "user_id": user_id},
        {"$set": doc},
        upsert=True,
    )
    return {k: v for k, v in doc.items() if k != "_id"}


async def delete_user_slack_mapping(user_id: str) -> bool:
    """Remove a user's Slack mapping."""
    result = await db.get_settings_collection().delete_one(
        {"setting_type": "user_slack_mapping", "user_id": user_id}
    )
    return result.deleted_count > 0


async def get_slack_mapping_for_user(user_id: str) -> Optional[dict]:
    """Get Slack mapping for a specific user."""
    return await db.get_settings_collection().find_one(
        {"setting_type": "user_slack_mapping", "user_id": user_id},
        {"_id": 0},
    )
