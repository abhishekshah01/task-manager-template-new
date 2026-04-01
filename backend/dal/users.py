"""Data access layer for user documents in MongoDB."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

import backend.database as db


async def get_user_by_email(email: str, include_password: bool = False) -> Optional[dict]:
    """Look up a user by email. Returns the doc without _id.

    When include_password is False (default), also excludes password_hash.
    Pass include_password=True only from auth_service for credential verification.
    """
    projection: dict = {"_id": 0}
    if not include_password:
        projection["password_hash"] = 0
    return await db.get_users_collection().find_one(
        {"email": email}, projection
    )


async def get_user_by_id(user_id: str) -> Optional[dict]:
    """Look up a user by UUID. Returns the doc without _id or password_hash."""
    return await db.get_users_collection().find_one(
        {"user_id": user_id}, {"_id": 0, "password_hash": 0}
    )


async def update_user_role(user_id: str, role: str) -> bool:
    """Update a user's role atomically. Returns True if updated."""
    result = await db.get_users_collection().update_one(
        {"user_id": user_id},
        {"$set": {"role": role}, "$addToSet": {"roles": role}},
    )
    return result.modified_count > 0


async def update_password(user_id: str, password_hash: str) -> bool:
    """Update a user's password hash. Returns True if a user was updated."""
    result = await db.get_users_collection().update_one(
        {"user_id": user_id}, {"$set": {"password_hash": password_hash}}
    )
    return result.modified_count > 0


async def update_user_team(user_id: str, team: str) -> bool:
    """Update a user's team assignment."""
    result = await db.get_users_collection().update_one(
        {"user_id": user_id}, {"$set": {"team": team}}
    )
    return result.modified_count > 0


async def list_all_users() -> list[dict]:
    """Return all users without sensitive fields."""
    cursor = db.get_users_collection().find(
        {}, {"_id": 0, "password_hash": 0}
    )
    return await cursor.to_list(length=500)


async def create_user(
    email: str,
    name: str,
    password_hash: Optional[str],
    auth_type: str,
    picture: Optional[str] = None,
    role: str = "MEMBER",
) -> str:
    """Insert a new user document. Returns the generated UUID user_id."""
    user_id = str(uuid.uuid4())
    roles = [role]
    doc = {
        "user_id": user_id,
        "email": email,
        "name": name,
        "password_hash": password_hash,
        "picture": picture,
        "auth_type": auth_type,
        "role": role,
        "roles": roles,
        "created_at": datetime.now(timezone.utc),
    }
    await db.get_users_collection().insert_one(doc)
    return user_id
