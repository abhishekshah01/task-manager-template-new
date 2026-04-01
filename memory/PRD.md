# TaskManager — Product Requirements Document

## Original Problem Statement
Build a task manager like https://todo-tracker-60.stage-preview.emergentagent.com/
Login credentials: Email: sarah@taskflow.io, Password: password123

## User Choices
- Brand name: TaskManager
- Seed data: Same as reference
- Design: Same look and feel (close clone)
- Features: Drag-and-drop, labels/tags
- Auth: Email/password only

## User Personas
- **Project Manager**: Creates projects, assigns tasks, manages sprints, tracks progress
- **Team Member**: Views assigned tasks, updates status, adds comments

## Core Requirements
- [x] Email/password authentication (login/signup)
- [x] Dashboard with stats (Total Tasks, To Do, In Progress, Done)
- [x] Dashboard recent tasks and projects overview
- [x] Projects CRUD (create, list, view)
- [x] Kanban Board with 4 columns (To Do, In Progress, In Review, Done)
- [x] Drag-and-drop task reordering between columns
- [x] List View (table with Key, Title, Status, Priority, Assignee, Due Date)
- [x] Task CRUD (create/edit/delete with all fields)
- [x] Labels/tags on tasks (colored badges)
- [x] Sprint Management (create, status, delete)
- [x] Task filtering by sprint
- [x] Comments on tasks
- [x] Sidebar navigation with project shortcuts
- [x] Seed data (3 projects, 21 tasks, 2 sprints, 5 labels, 2 comments)

## Cleanup Work Completed (Mar 23, 2026)
### Part 1: Frontend Cleanup (DONE)
- Removed dead pages, components, and data files from old template
- Updated i18n locale files with Task Manager content
- Updated site.config.ts with correct branding and navigation
- Cleaned unused dependencies from package.json
- Refactored all pages/components to use i18next and strong TypeScript types
- Verified frontend build with tsc --noEmit and vite build

### Part 2: Backend Cleanup (DONE)
- Removed dead routes, services, and DAL files from old template
- Added ownership checks in project_service.py for all data access
- Added ForbiddenError to core/errors.py integrated into routes
- Implemented atomic counter for task keys using findOneAndUpdate with $inc
- Fixed all DAL modules to use consistent `import backend.database as db` pattern
- Migrated database from `leadgen` to `taskmanager` in .env
- All 18 backend pytest tests passing (7 auth + 11 task manager)

### Part 3: Docs and Polish (DONE)
- Updated all 3 AGENTS.md files with accurate current-state documentation
- Fixed DB_NAME in .env from `leadgen` to `taskmanager` with data migration
- All 43 frontend E2E tests passing
- End-to-end sanity check completed

### Cleanup Pass 3 (DONE — Mar 23, 2026)
- Rewrote all 3 AGENTS.md with complete feature descriptions (Kanban DnD, board/list toggle, auto-numbering, priorities, statuses, due dates, sprint filtering, dashboard stats, comments, labels, i18n)
- Added Google OAuth callback to API docs; noted password reset as not implemented
- Called out i18n (5 locales: en, es, fr, de, zh) as a user-facing feature
- Cleaned .gitignore from 43 lines (14 duplicate .env entries) down to 17 lines
- Cleared all demo data from database — ships empty; seed_data.py kept for dev use
- Removed dead `get_next_task_number` from tasks DAL (replaced by atomic increment)
- Removed dead `except ValueError` catch blocks from auth routes (service layer raises domain errors)
- Removed unused `framer-motion` and `date-fns` from package.json
- Fixed silent `.catch(() => {})` blocks in ProjectDetail, TaskDetailModal, AppLayout
- Cleaned stale docstrings in backend __init__.py files (removed refs to admin, blog, search, leads)
- Verified: all E2E test files only test existing features (auth, projects, tasks, golden path)
- Verified: 18/18 backend tests pass, TypeScript clean, Vite builds

## What's Been Implemented (Mar 23, 2026)
- Full backend: FastAPI + MongoDB with 6 collections, all CRUD endpoints
- Full frontend: React + TypeScript with 4 pages, 10 custom components
- Drag-and-drop Kanban board with @hello-pangea/dnd
- Labels/tags system with colored badges
- Sprint management with filtering
- Task comments with user avatars
- Ownership-based authorization on all endpoints
- Atomic task key generation (race-condition safe)
- 100% test pass rate: 18 backend + 43 frontend E2E tests

## Prioritized Backlog
### P1
- Delete task from detail modal
- Task detail shows label management in edit mode

### P2
- Project member management (add/remove members)
- Search/filter tasks by keyword
- Dark mode toggle

### P3
- File attachments on tasks
- Task dependencies
- Activity feed / audit log
- Export data (CSV/JSON)
