"""HTTP route handlers — thin layer that parses requests, calls services, returns responses.

Rules:
  1. No business logic — validation and domain rules live in services.
  2. No direct DAL access — always go through a service function.
  3. Catch domain errors (core/errors.py) and map to HTTPException with status_code.
  4. Auth is Bearer token based — use auth_helpers.extract_bearer_token(request).

Routers:
    auth.py      /api/auth      signup, login, google/callback, me, logout
    projects.py  /api           projects, tasks, sprints, comments, labels, dashboard
"""
