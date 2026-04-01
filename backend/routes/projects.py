"""Routes for projects, issues, comments, dashboard, and search in do.it."""
from fastapi import APIRouter, HTTPException, Request

from pymongo.errors import DuplicateKeyError

from backend.core.errors import ForbiddenError, NotFoundError
from backend.models.requests import (
    CreateCommentRequest,
    CreateInitiativeRequest,
    CreateIssueRequest,
    CreateProjectRequest,
    UpdateIssueRequest,
    UpdateIssueStatusRequest,
    UpdateProjectRequest,
    UpdateUserTeamRequest,
)
from backend.routes.auth_helpers import extract_bearer_token
from backend.services import auth_service
from backend.services import project_service

router = APIRouter(prefix="/api", tags=["projects"])


async def _get_user(request: Request):
    token = extract_bearer_token(request)
    user = await auth_service.get_current_user(token)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


def _handle_domain_error(exc: Exception):
    if isinstance(exc, NotFoundError):
        raise HTTPException(status_code=404, detail=str(exc))
    if isinstance(exc, ForbiddenError):
        raise HTTPException(status_code=403, detail=str(exc))
    if isinstance(exc, DuplicateKeyError):
        raise HTTPException(status_code=409, detail="A project with that key already exists")
    raise exc


# ── Projects ──

@router.post("/projects")
async def create_project(request: Request, body: CreateProjectRequest):
    user = await _get_user(request)
    try:
        return await project_service.create_project(
            body.name, body.key, body.description, user.user_id,
        )
    except Exception as exc:
        _handle_domain_error(exc)


@router.get("/projects")
async def list_projects(request: Request, limit: int = 200):
    await _get_user(request)
    return await project_service.list_projects(limit=min(limit, 200))


@router.get("/projects/by-key/{key}")
async def get_project_by_key(request: Request, key: str):
    user = await _get_user(request)
    try:
        return await project_service.get_project_by_key(key, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.get("/projects/{project_id}")
async def get_project(request: Request, project_id: str):
    user = await _get_user(request)
    try:
        return await project_service.get_project(project_id, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.put("/projects/{project_id}")
async def update_project(request: Request, project_id: str, body: UpdateProjectRequest):
    user = await _get_user(request)
    updates = body.model_dump(exclude_none=True)
    try:
        return await project_service.update_project(project_id, user.user_id, updates)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.delete("/projects/{project_id}")
async def delete_project(request: Request, project_id: str):
    user = await _get_user(request)
    try:
        await project_service.delete_project(project_id, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)
    return {"message": "Project deleted"}


# ── Board Issues ──

@router.get("/projects/key/{key}/board/{board_type}")
async def list_board_issues(request: Request, key: str, board_type: str):
    user = await _get_user(request)
    try:
        return await project_service.list_board_issues(key, board_type, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


# ── Issues ──

@router.post("/projects/{project_id}/issues")
async def create_issue(request: Request, project_id: str, body: CreateIssueRequest):
    user = await _get_user(request)
    try:
        return await project_service.create_issue(
            project_id, user.user_id, body.title, body.description,
            body.issue_type, body.status, body.priority,
            body.assignee_id, body.due_date, body.release_date,
            body.parent_issue_id, body.environment,
        )
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.post("/projects/{project_id}/initiatives")
async def create_initiative(request: Request, project_id: str, body: CreateInitiativeRequest):
    user = await _get_user(request)
    try:
        return await project_service.create_initiative(
            project_id, user.user_id, body.title, body.description,
            body.priority, body.release_date,
            body.create_design, body.create_frontend,
            body.create_backend, body.create_qa,
        )
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.get("/issues/{issue_id}")
async def get_issue(request: Request, issue_id: str):
    user = await _get_user(request)
    try:
        return await project_service.get_issue(issue_id, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.get("/issues/by-key/{issue_key}")
async def get_issue_by_key(request: Request, issue_key: str):
    user = await _get_user(request)
    try:
        return await project_service.get_issue_by_key(issue_key, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.put("/issues/{issue_id}")
async def update_issue(request: Request, issue_id: str, body: UpdateIssueRequest):
    user = await _get_user(request)
    updates = body.model_dump(exclude_none=True)
    try:
        return await project_service.update_issue(issue_id, user.user_id, updates)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.put("/issues/{issue_id}/status")
async def update_issue_status(request: Request, issue_id: str, body: UpdateIssueStatusRequest):
    user = await _get_user(request)
    updates: dict = {"status": body.status}
    if body.order is not None:
        updates["order"] = body.order
    try:
        return await project_service.update_issue(issue_id, user.user_id, updates)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.delete("/issues/{issue_id}")
async def delete_issue(request: Request, issue_id: str):
    user = await _get_user(request)
    try:
        await project_service.delete_issue(issue_id, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)
    return {"message": "Issue deleted"}


# ── Comments ──

@router.get("/issues/{issue_id}/comments")
async def list_comments(request: Request, issue_id: str):
    user = await _get_user(request)
    try:
        return await project_service.list_comments(issue_id, user.user_id)
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


@router.post("/issues/{issue_id}/comments")
async def create_comment(request: Request, issue_id: str, body: CreateCommentRequest):
    user = await _get_user(request)
    try:
        return await project_service.create_comment(
            issue_id, user.user_id, user.name, body.content,
        )
    except (NotFoundError, ForbiddenError) as exc:
        _handle_domain_error(exc)


# ── Dashboard ──

@router.get("/dashboard")
async def get_dashboard(request: Request):
    user = await _get_user(request)
    return await project_service.get_dashboard_stats(user.user_id)


# ── Search ──

@router.get("/search")
async def search(request: Request, q: str = ""):
    user = await _get_user(request)
    if not q or len(q) < 2:
        return []
    return await project_service.search_issues(user.user_id, q)


# ── Cross-project ──

@router.get("/cross-project/board")
async def cross_project_board(
    request: Request,
    issue_type: str = "",
    assignee_id: str = "",
    project_id: str = "",
    environments: str = "",
):
    user = await _get_user(request)
    env_list = [e for e in environments.split(",") if e] if environments else None
    return await project_service.list_cross_project_issues(
        user.user_id,
        issue_type=issue_type or None,
        assignee_id=assignee_id or None,
        project_id=project_id or None,
        environments=env_list,
    )


# ── Users ──

@router.get("/users")
async def list_users(request: Request):
    await _get_user(request)
    return await project_service.list_users()


@router.put("/users/{user_id}/team")
async def update_user_team(request: Request, user_id: str, body: UpdateUserTeamRequest):
    caller = await _get_user(request)
    if caller.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    success = await project_service.update_user_team(user_id, body.team)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Team updated"}
