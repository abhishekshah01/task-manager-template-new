# do.it Backend — AGENTS.md

## Stack
FastAPI, Motor (async MongoDB), Pydantic v2, passlib (bcrypt), PyJWT

## Layered Architecture
```
routes/         ← HTTP handlers (auth.py, projects.py, settings.py)
services/       ← Business logic (auth_service.py, project_service.py, slack_service.py)
dal/            ← Database queries (users.py, projects.py, issues.py, comments.py, settings.py)
models/         ← Pydantic DTOs (requests.py, responses.py)
core/           ← JWT tokens, error classes
middleware/     ← Body limit, request ID logging
database.py     ← MongoDB collection accessors + index creation
config.py       ← pydantic-settings from backend/.env
```

## Collections
- **users**: user_id, email, name, password_hash, auth_type, role, roles[], team (PRODUCT/DESIGN/FRONTEND/BACKEND/QA), picture, created_at
- **projects**: project_id, name, key (unique 2-5 char), description, owner_id, issue_counter, created_at, updated_at
- **issues**: issue_id, project_id, issue_key (auto: KEY-N), issue_type, title, description, status, priority, assignee_id, reporter_id, due_date, release_date, parent_issue_id, child_issue_ids[], environment (EPH/DEV/PROD for BUGs), order, created_at, updated_at
- **comments**: comment_id, issue_id, user_id, user_name, content, created_at
- **settings**: setting_type ("slack"|"user_slack_mapping"), webhook_url, bot_token, default_channel, notifications_enabled, app_url (for slack); user_id, slack_user_id, user_name (for mappings)

## Key Patterns
- All responses exclude `_id` (MongoDB ObjectId) via projection `{"_id": 0}`
- `get_user_by_id` excludes `password_hash`; `get_user_by_email` excludes `password_hash` by default (optional `include_password=True` for auth)
- `SECRET_KEY` has no default value — app raises `ValueError` at startup if not set
- **Rate limiting enabled by default** (`RATELIMIT_ENABLED=True`); login/signup: 20/minute per IP
- **MongoDB bound to 127.0.0.1** only (changed from `bind_ip_all`)
- Atomic issue counter increment via `find_one_and_update` with `$inc`
- Atomic role update via `$set` + `$addToSet` in single operation
- Initiative creation atomically generates parent + N child issues
- Child issue fetching parallelized with `asyncio.gather` for initiative boards
- **N+1 query elimination**: `list_projects` and `get_dashboard_stats` use batch aggregation (`count_issues_by_projects`) for issue counts
- **Efficient order determination**: `create_issue` and `create_initiative` use `count_documents` (not full issue fetch); board queries sort by `(order, created_at)` for deterministic tie-breaking on concurrent creates
- **Pagination**: `list_projects` accepts optional `limit` param (default/max 200) to cap result sets
- **Rate limiting**: login/signup limited to 20/minute per IP (enabled by default)
- **Indexes**: issues collection indexed on `project_id`, `(project_id, issue_type)`, `(project_id, status)`; comments indexed on `issue_id`, `project_id`
- **Body size limit**: validates Content-Length header — malformed/negative values return 400 immediately
- Shared workspace: any authenticated user can create/read/update content across all projects; only the project owner can delete a project or its issues
- Settings mutations require ADMIN role; team assignment requires ADMIN role
- Slack settings fetched once per notification via `_get_slack_settings_cached()` and passed through
- Slack webhook URL validated (must start with `https://hooks.slack.com/`)
- Slack bot_token masked in API responses; raw token never returned
- `verify_slack_signature()` HMAC SHA256 verification wired into `POST /api/settings/slack/events`
- Search queries regex-escaped to prevent ReDoS
- HTTP security headers added via middleware (X-Frame-Options, X-Content-Type-Options, HSTS)
- Body size limit enforced on both Content-Length and chunked/streaming body
- Settings compound index `(setting_type, user_id)` is unique
- APScheduler runs due-date checks every 6 hours
- Due-date queries use date range (`$gte`/`$lt`) instead of exact string match
- Deduplication window (10s) prevents duplicate Slack notifications; max-size guard clears dict at 10K entries
- `notifications_enabled` flag gates all Slack outbound messages

## Testing
- `python3 -m pytest -v backend/tests/` — 19 tests (auth: 7, projects/issues/comments/dashboard/search: 12)
- FakeCollection stubs in conftest.py simulate Motor collections in-memory
- Note: testing_agent consistently fails with EliteWorkflow infrastructure error; use manual curl + screenshots
