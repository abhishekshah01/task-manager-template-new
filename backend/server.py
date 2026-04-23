"""FastAPI application factory for do.it."""
import logging
import sys
from pathlib import Path

# Ensure /app is on sys.path so `backend.*` imports work when uvicorn is launched
# from /app/backend (as configured by supervisor).
_APP_ROOT = Path(__file__).resolve().parent.parent
if str(_APP_ROOT) not in sys.path:
    sys.path.insert(0, str(_APP_ROOT))

from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pythonjsonlogger.json import JsonFormatter as _JsonFormatter
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from backend.config import settings
from backend.database import ensure_indexes
from backend.middleware.body_limit import BodySizeLimitMiddleware
from backend.middleware.logging import RequestIDFilter, RequestIDMiddleware
from backend.rate_limit import limiter
from backend.routes import auth, projects, settings as settings_routes

# ── Structured JSON logging ──
_handler = logging.StreamHandler()
_handler.setFormatter(
    _JsonFormatter(
        fmt="%(asctime)s %(levelname)s %(name)s %(message)s %(request_id)s",
        rename_fields={"asctime": "timestamp", "levelname": "level"},
    )
)
_handler.addFilter(RequestIDFilter())

logging.root.handlers.clear()
logging.root.addHandler(_handler)
logging.root.setLevel(logging.INFO)

_scheduler = AsyncIOScheduler()


async def _run_due_date_check():
    """Wrapper to run the async due-date check inside the scheduler."""
    try:
        from backend.services.slack_service import check_approaching_due_dates
        await check_approaching_due_dates()
    except Exception:
        logging.getLogger(__name__).exception("Due-date scheduler error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: ensure MongoDB indexes exist + start scheduler."""
    await ensure_indexes()

    # Schedule due-date checks every 6 hours
    _scheduler.add_job(
        _run_due_date_check,
        "interval",
        hours=6,
        id="due_date_check",
        replace_existing=True,
    )
    _scheduler.start()
    logging.getLogger(__name__).info("APScheduler started — due-date checks every 6h")

    yield

    _scheduler.shutdown(wait=False)


app = FastAPI(title="do.it API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(BodySizeLimitMiddleware)
app.add_middleware(RequestIDMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    return response

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(settings_routes.router)


@app.get("/api/health")
async def health():
    """Basic health check."""
    return {"status": "healthy"}
