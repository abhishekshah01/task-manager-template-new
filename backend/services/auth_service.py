"""Auth business logic: signup, login, Google OAuth, and JWT-based session resolution."""
from __future__ import annotations

from typing import Optional

import httpx

from backend.auth import hash_password_async, verify_password_async
from backend.config import settings
from backend.core.errors import AuthenticationError, ConflictError
from backend.core.jwt_tokens import create_access_token, decode_access_token
from backend.dal import users as dal_users
from backend.models.responses import UserResponse


async def signup(email: str, password: str, name: str) -> tuple[str, str]:
    """Create a new user account.

    Returns (user_id, access_token).
    Raises ConflictError if the email is already registered.
    """
    existing = await dal_users.get_user_by_email(email)
    if existing:
        raise ConflictError("Email already registered")

    hashed = await hash_password_async(password)
    user_id = await dal_users.create_user(
        email=email,
        name=name,
        password_hash=hashed,
        auth_type="email",
    )
    token = create_access_token(user_id, "MEMBER", ["MEMBER"])
    return user_id, token


async def login(email: str, password: str) -> tuple[str, str]:
    """Authenticate with email/password.

    Returns (user_id, access_token).
    Raises AuthenticationError if credentials are invalid.
    """
    user = await dal_users.get_user_by_email(email, include_password=True)
    if not user or not user.get("password_hash"):
        raise AuthenticationError("Invalid credentials")

    if not await verify_password_async(password, user["password_hash"]):
        raise AuthenticationError("Invalid credentials")

    role = user.get("role", "user")
    roles = user.get("roles", [role])
    token = create_access_token(user["user_id"], role, roles)
    return user["user_id"], token


async def google_login(session_id: str) -> tuple[str, str]:
    """Exchange an Emergent Auth session_id for a JWT.

    Returns (user_id, access_token).
    Raises AuthenticationError if the Google session is invalid.
    """
    user_info = await _exchange_google_session(session_id)
    if not user_info:
        raise AuthenticationError("Invalid Google session")

    email = user_info.get("email")
    name = user_info.get("name", email)
    picture = user_info.get("picture")

    # Find-or-create: existing users get logged in, new users are auto-registered
    user = await dal_users.get_user_by_email(email)
    if user:
        user_id = user["user_id"]
        role = user.get("role", "user")
        roles = user.get("roles", [role])
    else:
        user_id = await dal_users.create_user(
            email=email,
            name=name,
            password_hash=None,
            auth_type="google",
            picture=picture,
        )
        role = "MEMBER"
        roles = ["MEMBER"]

    token = create_access_token(user_id, role, roles)
    return user_id, token


async def get_current_user(token: str) -> Optional[UserResponse]:
    """Validate JWT and fetch user. Returns UserResponse or None."""
    payload = decode_access_token(token)
    if not payload:
        return None

    user_id = payload["sub"]
    user = await dal_users.get_user_by_id(user_id)
    if not user:
        return None

    role = user.get("role", "user")
    roles = user.get("roles", [role])
    return UserResponse(
        user_id=user["user_id"],
        email=user["email"],
        name=user["name"],
        picture=user.get("picture"),
        auth_type=user["auth_type"],
        role=role,
        roles=roles,
    )


async def _exchange_google_session(session_id: str) -> Optional[dict]:
    """Exchange an Emergent Auth session_id for user info."""
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            f"{settings.EMERGENT_AUTH_URL}/api/auth/session/{session_id}"
        )
        if resp.status_code != 200:
            return None
        data = resp.json()

        email = data.get("email")
        if not email or not isinstance(email, str):
            return None

        return data
