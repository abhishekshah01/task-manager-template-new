"""Business logic layer — orchestrates DAL calls and enforces domain rules.

Rules:
  1. Raise domain errors from core/errors.py. Routes catch and map to HTTP codes.
  2. Never import or use HTTP objects (Request, Response, HTTPException).
  3. Call DAL functions, not database.py directly.

Modules:
    auth_service    -- signup, login, Google OAuth, JWT verification.
    project_service -- project/task/sprint/comment/label CRUD with ownership checks.
"""
