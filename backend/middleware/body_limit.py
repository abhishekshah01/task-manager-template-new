"""ASGI middleware that enforces a maximum request body size.

Checks Content-Length header when present, and also enforces the limit
on the actual body stream to handle chunked / streaming uploads.
"""

from __future__ import annotations

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from backend.config import settings


class BodySizeLimitMiddleware:
    """Return 413 Payload Too Large when body exceeds the configured max."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        max_body = settings.MAX_BODY_SIZE

        # Fast reject via Content-Length header when available
        headers = dict(scope.get("headers", []))
        raw_length = headers.get(b"content-length", b"")
        if raw_length:
            try:
                content_length = int(raw_length)
                if content_length < 0:
                    raise ValueError("negative")
            except (ValueError, TypeError):
                response = JSONResponse(
                    {"detail": "Invalid Content-Length header"},
                    status_code=400,
                )
                await response(scope, receive, send)
                return
            if content_length > max_body:
                response = JSONResponse(
                    {"detail": "Request body too large"},
                    status_code=413,
                )
                await response(scope, receive, send)
                return

        # Wrap receive to enforce limit on the actual streamed body
        total_read = 0
        rejected = False

        async def limited_receive():
            nonlocal total_read, rejected
            message = await receive()
            if message.get("type") == "http.request":
                body = message.get("body", b"")
                total_read += len(body)
                if total_read > max_body:
                    rejected = True
                    raise _BodyTooLargeError()
            return message

        try:
            await self.app(scope, limited_receive, send)
        except _BodyTooLargeError:
            response = JSONResponse(
                {"detail": "Request body too large"},
                status_code=413,
            )
            await response(scope, receive, send)


class _BodyTooLargeError(Exception):
    """Internal sentinel raised when streamed body exceeds the limit."""
