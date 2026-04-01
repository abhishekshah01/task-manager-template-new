"""Pydantic request DTOs for do.it API."""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


# ── Auth ──

class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(min_length=1)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GoogleCallbackRequest(BaseModel):
    session_id: str


# ── Enum literals ──

IssueType = Literal["INITIATIVE", "DESIGN", "FRONTEND", "BACKEND", "QA", "BUG"]
IssueStatus = Literal["backlog", "in_progress", "review", "done"]
IssuePriority = Literal["low", "medium", "high", "critical"]
UserRole = Literal["ADMIN", "MEMBER", "VIEWER"]
UserTeam = Literal["PRODUCT", "DESIGN", "FRONTEND", "BACKEND", "QA"]
BugEnvironment = Literal["EPH", "DEV", "PROD"]


# ── Projects ──

class CreateProjectRequest(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    key: str = Field(min_length=2, max_length=5, pattern=r"^[A-Z]+$")
    description: str = ""


class UpdateProjectRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


# ── Issues ──

class CreateIssueRequest(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: str = ""
    issue_type: IssueType
    status: IssueStatus = "backlog"
    priority: IssuePriority = "medium"
    assignee_id: Optional[str] = None
    due_date: Optional[str] = None
    release_date: Optional[str] = None
    parent_issue_id: Optional[str] = None
    environment: Optional[BugEnvironment] = None


class CreateInitiativeRequest(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: str = ""
    priority: IssuePriority = "medium"
    release_date: Optional[str] = None
    create_design: bool = True
    create_frontend: bool = True
    create_backend: bool = True
    create_qa: bool = True


class UpdateIssueRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[IssueStatus] = None
    priority: Optional[IssuePriority] = None
    assignee_id: Optional[str] = None
    due_date: Optional[str] = None
    release_date: Optional[str] = None
    order: Optional[int] = None
    environment: Optional[BugEnvironment] = None


class UpdateUserTeamRequest(BaseModel):
    team: UserTeam


class UpdateIssueStatusRequest(BaseModel):
    status: IssueStatus
    order: Optional[int] = None


# ── Comments ──

class CreateCommentRequest(BaseModel):
    content: str = Field(min_length=1, max_length=5000)


# ── Settings ──

class SlackSettingsRequest(BaseModel):
    webhook_url: Optional[str] = None
    bot_token: Optional[str] = None
    default_channel: Optional[str] = None
    notifications_enabled: Optional[bool] = None
    app_url: Optional[str] = None


class UserSlackMappingRequest(BaseModel):
    slack_user_id: str = Field(min_length=1, max_length=50)
    user_name: str = Field(min_length=1, max_length=200)
