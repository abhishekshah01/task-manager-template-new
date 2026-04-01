"""Pydantic response DTOs returned by API endpoints."""
from typing import Optional

from pydantic import BaseModel


class UserResponse(BaseModel):
    """Public-facing user representation."""
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    auth_type: str
    role: str = "user"
    roles: list[str] = ["user"]


class MessageResponse(BaseModel):
    """Generic success message."""
    message: str
