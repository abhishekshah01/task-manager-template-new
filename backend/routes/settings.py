"""Routes for Slack settings and user mappings in do.it."""
import hashlib
import hmac
import time

from fastapi import APIRouter, HTTPException, Request

from backend.dal import settings as settings_dal
from backend.models.requests import (
    SlackSettingsRequest,
    UserSlackMappingRequest,
)
from backend.routes.auth_helpers import extract_bearer_token
from backend.services import auth_service

router = APIRouter(prefix="/api/settings", tags=["settings"])


async def verify_slack_signature(request: Request) -> bool:
    """Verify X-Slack-Signature HMAC on incoming Slack payloads.

    Call this from any future slash-command or event endpoint to ensure
    only genuine Slack payloads are accepted.
    """
    settings = await settings_dal.get_slack_settings()
    signing_secret = (settings or {}).get("signing_secret", "")
    if not signing_secret:
        raise HTTPException(status_code=403, detail="Slack signing secret not configured")

    timestamp = request.headers.get("X-Slack-Request-Timestamp", "")
    signature = request.headers.get("X-Slack-Signature", "")
    if not timestamp or not signature:
        raise HTTPException(status_code=403, detail="Missing Slack signature headers")

    # Protect against replay attacks (5 min window)
    if abs(time.time() - int(timestamp)) > 300:
        raise HTTPException(status_code=403, detail="Slack request timestamp too old")

    body = await request.body()
    sig_basestring = f"v0:{timestamp}:{body.decode('utf-8')}"
    computed = "v0=" + hmac.new(
        signing_secret.encode(), sig_basestring.encode(), hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(computed, signature):
        raise HTTPException(status_code=403, detail="Invalid Slack signature")
    return True


async def _get_user(request: Request):
    token = extract_bearer_token(request)
    user = await auth_service.get_current_user(token)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


async def _require_admin(request: Request):
    """Authenticate and verify the user has ADMIN role."""
    user = await _get_user(request)
    role = user.role if hasattr(user, "role") else "user"
    roles = user.roles if hasattr(user, "roles") else []
    if role != "ADMIN" and "ADMIN" not in roles:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ── Slack Settings ──

@router.get("/slack")
async def get_slack_settings(request: Request):
    await _get_user(request)
    settings = await settings_dal.get_slack_settings()
    if not settings:
        return {
            "setting_type": "slack",
            "webhook_url": "",
            "bot_token": "",
            "default_channel": "",
            "notifications_enabled": False,
            "app_url": "",
        }
    # Mask the bot token for security
    result = {**settings}
    if result.get("bot_token"):
        token = result["bot_token"]
        result["bot_token_masked"] = token[:8] + "..." + token[-4:] if len(token) > 12 else "***"
        del result["bot_token"]
    else:
        result["bot_token_masked"] = ""
    return result


@router.put("/slack")
async def update_slack_settings(request: Request, body: SlackSettingsRequest):
    await _require_admin(request)
    data = body.model_dump(exclude_none=True)
    # Validate webhook URL format
    wh = data.get("webhook_url", "").strip()
    if wh and not wh.startswith("https://hooks.slack.com/"):
        raise HTTPException(status_code=400, detail="Webhook URL must start with https://hooks.slack.com/")
    result = await settings_dal.upsert_slack_settings(data)
    # Mask token in response
    if result.get("bot_token"):
        token = result["bot_token"]
        result["bot_token_masked"] = token[:8] + "..." + token[-4:] if len(token) > 12 else "***"
        del result["bot_token"]
    else:
        result["bot_token_masked"] = ""
    return result


@router.post("/slack/test")
async def test_slack_webhook(request: Request):
    """Send a test message to verify webhook configuration."""
    await _require_admin(request)
    settings = await settings_dal.get_slack_settings()
    if not settings or not settings.get("webhook_url"):
        raise HTTPException(status_code=400, detail="Slack webhook URL not configured")

    import httpx
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                settings["webhook_url"],
                json={"text": "Test notification from do.it -- Slack integration is working!"},
            )
            if resp.status_code == 200:
                return {"success": True, "message": "Test message sent successfully"}
            return {"success": False, "message": f"Slack returned status {resp.status_code}"}
    except Exception as e:
        return {"success": False, "message": str(e)}


# ── User Slack Mappings ──

@router.get("/slack/mappings")
async def list_user_slack_mappings(request: Request):
    await _get_user(request)
    return await settings_dal.get_user_slack_mappings()


@router.put("/slack/mappings/{user_id}")
async def upsert_user_slack_mapping(
    request: Request, user_id: str, body: UserSlackMappingRequest,
):
    await _require_admin(request)
    return await settings_dal.upsert_user_slack_mapping(
        user_id, body.slack_user_id, body.user_name,
    )


@router.delete("/slack/mappings/{user_id}")
async def delete_user_slack_mapping(request: Request, user_id: str):
    await _require_admin(request)
    success = await settings_dal.delete_user_slack_mapping(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Mapping not found")
    return {"message": "Mapping deleted"}



@router.post("/slack/events")
async def slack_events(request: Request):
    """Inbound Slack events endpoint. Verifies HMAC signature before processing."""
    await verify_slack_signature(request)
    body = await request.json()
    # Handle Slack URL verification challenge
    if body.get("type") == "url_verification":
        return {"challenge": body.get("challenge", "")}
    # Stub: log event type, extend with real handlers as needed
    return {"ok": True}
