# do.it — Project Management Application

## Overview
**do.it** is a production-ready project management application similar to JIRA/Asana, built with React + FastAPI + MongoDB.

## Architecture
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS 3 + shadcn/ui + @hello-pangea/dnd
- **Backend**: FastAPI + Motor (async MongoDB) + Pydantic v2
- **Database**: MongoDB (collections: users, projects, issues, comments, settings)

## Features
1. **Authentication**: JWT-based email/password auth (signup, login, me, logout)
2. **Projects**: CRUD with key prefixes (e.g., MAR, AP), issue counters
3. **Issues**: 6 types (INITIATIVE, DESIGN, FRONTEND, BACKEND, QA, BUG), 4 statuses (backlog, in_progress, review, done), 4 priorities (low, medium, high, critical)
4. **Kanban Boards**: 5 boards per project (Initiatives, Design, Frontend, Backend, Bugs) with drag-and-drop
5. **Initiative-Task Linking**: Auto-create child tasks (Design, Frontend, Backend, QA) when creating an initiative
6. **Team Owners**: Each child task of an initiative shows its team owner; displayed on initiative cards and side panel
7. **Issue Side Panel**: Right-side panel with editable title, status, priority, dates, description, team owners, linked tasks, comments
8. **Dashboard**: Stats overview, project list, recent issues
9. **Cross-Project Board**: /cross-project view with filter bar (Type, Assignee scoped by team, Project, Bug Environment)
10. **User Teams**: Users belong to a team (PRODUCT, DESIGN, FRONTEND, BACKEND, QA)
11. **Bug Environments**: BUG issues have environment field (EPH, DEV, PROD) with filterable checkboxes
12. **Date Display**: Past dates shown in red; today and future dates in normal color
13. **Global Search**: Search issues by title or key
14. **Comments with @Mentions**: Add/view comments with @mention autocomplete; mentions render as styled blue pill tags
15. **Slack Integration**: Admin settings page for configuring Slack webhook URL, bot token for DMs, user-to-Slack ID mappings
16. **Slack Notifications**: Status changes, assignee changes, @mentions in comments trigger Slack channel notifications
17. **Slack DMs**: When a user with a Slack mapping is @mentioned or assigned, they receive a DM via bot token
18. **Due Date Reminders**: APScheduler background job checks every 6h for issues due tomorrow and sends Slack notifications

## URL Structure
- `/login` — Auth page
- `/dashboard` — Overview with stats
- `/project/:key/:boardType` — Kanban board (e.g., /project/MAR/frontend)
- `/issue/:issueKey` — Dedicated issue detail page (e.g., /issue/MAR-1)
- `/cross-project` — Cross-project kanban with filter bar
- `/settings` — Slack integration admin panel

## API Endpoints (all prefixed with /api)
- **Auth**: POST /auth/signup, POST /auth/login, GET /auth/me, POST /auth/logout
- **Projects**: GET/POST /projects, GET/PUT/DELETE /projects/:id, GET /projects/by-key/:key
- **Board Issues**: GET /projects/key/:key/board/:boardType
- **Issues**: POST /projects/:id/issues, POST /projects/:id/initiatives, GET/PUT/DELETE /issues/:id, PUT /issues/:id/status, GET /issues/by-key/:key
- **Comments**: GET/POST /issues/:id/comments
- **Dashboard**: GET /dashboard
- **Search**: GET /search?q=
- **Cross-Project**: GET /cross-project/board?issue_type=&assignee_id=&project_id=&environments=
- **Users**: GET /users, PUT /users/:id/team
- **Settings**: GET/PUT /settings/slack, POST /settings/slack/test
- **Slack Mappings**: GET /settings/slack/mappings, PUT/DELETE /settings/slack/mappings/:user_id

## Design
- Swiss/high-contrast design (black + white)
- Fonts: Chivo (headings), IBM Plex Sans (body), JetBrains Mono (code/keys)
- Sharp edges (border-radius: 0.125rem)
- Color-coded issue type badges

## Seed Data
- Users: alex@doit.io (PRODUCT), jordan@doit.io (DESIGN), sam@doit.io (FRONTEND), taylor@doit.io (BACKEND), riley@doit.io (QA) — all password123
- Projects: Mobile App Redesign (MAR), API Platform (AP)
- 19 issues with team-specific assignees, initiative-child linking, bug environments

## How to Convert to a Different Domain
1. Update `site.config.ts` — app name, description
2. Update `theme.config.ts` — colors, fonts
3. Update `index.css` — CSS variables
4. Update `index.html` — title, meta
5. Update `backend/.env` — DB_NAME
6. Update seed data in `backend/scripts/seed_data.py`

## Security
- JWT tokens with 7-day expiry
- **SECRET_KEY required** — no default value; app crashes at startup with clear error if env var is missing
- **MongoDB bound to 127.0.0.1** — only accepts local connections (changed from bind_ip_all)
- **Rate limiting enabled by default** — login and signup limited to 20/minute per IP
- Project ownership verification on delete endpoints only (delete_project, delete_issue)
- Shared workspace: any authenticated user can create/read/update content across all projects; only the project owner can delete a project or its issues
- Admin-only access for Settings page and user team assignment (checks both `user.role` and `user.roles` array)
- Password hashing with bcrypt
- Input validation with Pydantic
- Search input regex-escaped to prevent ReDoS
- Slack webhook URL validated (must start with `https://hooks.slack.com/`)
- Slack bot token masked in API responses (raw token never returned)
- Slack signature verification helper (`verify_slack_signature`) wired into `POST /api/settings/slack/events` inbound endpoint
- HTTP security headers: X-Frame-Options (DENY), X-Content-Type-Options (nosniff), Strict-Transport-Security
- Body size limit enforced on both Content-Length header and chunked/streaming body
- Settings index has unique constraint to prevent duplicate entries
- Sensitive fields (password_hash, _id) excluded from user DAL queries
- `get_user_by_email` accepts optional `include_password` param (defaults False)
- Token initialized from localStorage via module-level axios interceptor (not React useEffect — immune to StrictMode)
- Dedup dictionary for Slack notifications has max-size guard (10K entries, then full clear)

## Roles
- **ADMIN**: Full access. Can modify Settings (Slack integration), assign user teams. First admin: alex@doit.io
- **MEMBER**: Can view all projects and issues. Can only create/update/delete projects they own, create issues and comments within those projects. Cannot modify Settings or assign teams.

## Performance
- `list_projects` and `get_dashboard_stats` use batch aggregation for issue counts (no N+1 queries)
- `create_issue` and `create_initiative` use `count_documents` for order determination (not full issue fetch)
- Due-date reminder queries use date range comparison (`$gte`/`$lt`) instead of exact string match

## Frontend Constants
- Shared `TYPE_STYLES` and `BOARD_MAP` constants in `frontend/src/constants/issueStyles.ts` — single source of truth imported by IssueCard, IssueSidePanel, IssuePage, Dashboard, TopBar

## Tests
- 19 backend pytest tests (auth + project management)
- FakeCollection stubs for in-memory MongoDB testing
