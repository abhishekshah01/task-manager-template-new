"""Slack notification service for do.it.

Sends messages to Slack via Incoming Webhook (channel notifications)
and via Slack API chat.postMessage (DMs to mapped users).

All public functions are fire-and-forget — they log errors but never
raise, so callers don't need try/except.
"""
from __future__ import annotations

import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx

from backend.dal import settings as settings_dal
from backend.dal import users as users_dal

logger = logging.getLogger(__name__)

# Track recently sent notifications to prevent duplicates
# Key: "{action}:{issue_id}:{actor}" → timestamp
_recent_notifications: dict[str, float] = {}
_DEDUP_WINDOW_SECONDS = 10
_DEDUP_MAX_SIZE = 10_000


def _is_duplicate(key: str) -> bool:
    """Return True if a notification with this key was sent recently."""
    now = datetime.now(timezone.utc).timestamp()
    # Evict expired entries; if still over cap after eviction, clear all
    if len(_recent_notifications) > _DEDUP_MAX_SIZE:
        expired = [k for k, ts in _recent_notifications.items() if now - ts > _DEDUP_WINDOW_SECONDS]
        for k in expired:
            del _recent_notifications[k]
        if len(_recent_notifications) > _DEDUP_MAX_SIZE:
            _recent_notifications.clear()
    else:
        # Normal lazy cleanup
        expired = [k for k, ts in _recent_notifications.items() if now - ts > _DEDUP_WINDOW_SECONDS]
        for k in expired:
            del _recent_notifications[k]
    if key in _recent_notifications:
        return True
    _recent_notifications[key] = now
    return False


async def _get_slack_settings_cached() -> dict | None:
    """Fetch slack settings once (call at notification entry point and pass through)."""
    return await settings_dal.get_slack_settings()


async def _get_webhook_url() -> Optional[str]:
    """Fetch the configured Slack webhook URL from settings."""
    settings = await _get_slack_settings_cached()
    if not settings:
        return None
    url = settings.get("webhook_url", "").strip()
    return url if url else None


async def _get_bot_token() -> Optional[str]:
    """Fetch the configured Slack bot token from settings."""
    settings = await _get_slack_settings_cached()
    if not settings:
        return None
    token = settings.get("bot_token", "").strip()
    return token if token else None


async def _send_webhook_message(text: str, slack_settings: dict | None = None) -> bool:
    """Send a message to the configured Slack webhook URL.

    Pass slack_settings to avoid re-fetching from DB.
    """
    settings = slack_settings or await _get_slack_settings_cached()
    if not settings:
        logger.debug("Slack settings not configured, skipping notification")
        return False
    if not settings.get("notifications_enabled", False):
        logger.debug("Slack notifications disabled, skipping")
        return False
    url = settings.get("webhook_url", "").strip()
    if not url:
        logger.debug("Slack webhook URL not set, skipping notification")
        return False
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json={"text": text})
            if resp.status_code == 200:
                return True
            logger.warning("Slack webhook returned %s: %s", resp.status_code, resp.text)
            return False
    except Exception:
        logger.exception("Failed to send Slack webhook message")
        return False


async def _send_dm(slack_user_id: str, text: str, slack_settings: dict | None = None) -> bool:
    """Send a DM to a specific Slack user using the bot token."""
    settings = slack_settings or await _get_slack_settings_cached()
    token = (settings or {}).get("bot_token", "").strip() if settings else ""
    if not token:
        logger.debug("Slack bot token not configured, skipping DM")
        return False
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                "https://slack.com/api/chat.postMessage",
                headers={"Authorization": f"Bearer {token}"},
                json={"channel": slack_user_id, "text": text},
            )
            data = resp.json()
            if data.get("ok"):
                return True
            logger.warning("Slack DM failed: %s", data.get("error", "unknown"))
            return False
    except Exception:
        logger.exception("Failed to send Slack DM")
        return False


def _get_user_name_sync(user: Optional[dict]) -> str:
    """Extract user name from a user dict."""
    if not user:
        return "Unknown"
    return user.get("name", user.get("email", "Unknown"))


def _issue_link(app_url: str, issue_key: str) -> str:
    """Build a clickable issue URL for Slack messages."""
    if not app_url:
        return ""
    base = app_url.rstrip("/")
    return f"<{base}/issue/{issue_key}|View Issue>"


async def _get_app_url(slack_settings: dict | None = None) -> str:
    """Fetch the app_url from Slack settings."""
    settings = slack_settings or await _get_slack_settings_cached()
    if not settings:
        return ""
    return (settings.get("app_url") or "").strip()


# ── Public notification functions ──


async def notify_status_change(
    issue: dict, old_status: str, new_status: str, actor_user_id: str,
) -> None:
    """Send Slack notification for issue status change."""
    dedup_key = f"status:{issue['issue_id']}:{old_status}:{new_status}"
    if _is_duplicate(dedup_key):
        return

    actor = await users_dal.get_user_by_id(actor_user_id)
    actor_name = _get_user_name_sync(actor)
    slack_settings = await _get_slack_settings_cached()
    app_url = await _get_app_url(slack_settings)

    status_labels = {
        "backlog": "Backlog",
        "in_progress": "In Progress",
        "review": "Review",
        "done": "Done",
    }
    old_label = status_labels.get(old_status, old_status)
    new_label = status_labels.get(new_status, new_status)

    link = _issue_link(app_url, issue["issue_key"])
    text = (
        f"Status Update\n"
        f"[{issue['issue_key']}] {issue['title']}\n"
        f"Status: {old_label} -> {new_label}\n"
        f"Updated by: {actor_name}"
    )
    if link:
        text += f"\n{link}"
    await _send_webhook_message(text, slack_settings)


async def notify_assignee_change(
    issue: dict, old_assignee_id: Optional[str], new_assignee_id: Optional[str],
    actor_user_id: str,
) -> None:
    """Send Slack notification for assignee change."""
    dedup_key = f"assignee:{issue['issue_id']}:{new_assignee_id}"
    if _is_duplicate(dedup_key):
        return

    actor = await users_dal.get_user_by_id(actor_user_id)
    actor_name = _get_user_name_sync(actor)
    slack_settings = await _get_slack_settings_cached()
    app_url = await _get_app_url(slack_settings)

    old_user = await users_dal.get_user_by_id(old_assignee_id) if old_assignee_id else None
    new_user = await users_dal.get_user_by_id(new_assignee_id) if new_assignee_id else None

    old_name = _get_user_name_sync(old_user) if old_user else "Unassigned"
    new_name = _get_user_name_sync(new_user) if new_user else "Unassigned"

    link = _issue_link(app_url, issue["issue_key"])
    text = (
        f"Assignee Update\n"
        f"[{issue['issue_key']}] {issue['title']}\n"
        f"Assignee: {old_name} -> {new_name}\n"
        f"Updated by: {actor_name}"
    )
    if link:
        text += f"\n{link}"
    await _send_webhook_message(text, slack_settings)

    # DM the new assignee if they have a Slack mapping
    if new_assignee_id and new_assignee_id != actor_user_id:
        mapping = await settings_dal.get_slack_mapping_for_user(new_assignee_id)
        if mapping:
            dm_text = (
                f"You have been assigned to an issue\n"
                f"[{issue['issue_key']}] {issue['title']}\n"
                f"Assigned by: {actor_name}"
            )
            if link:
                dm_text += f"\n{link}"
            await _send_dm(mapping["slack_user_id"], dm_text, slack_settings)


async def notify_comment_mentions(
    issue: dict, comment_content: str, author_user_id: str, author_name: str,
) -> None:
    """Send Slack notification for @mentions in a comment."""
    # Parse mentions: @[Full Name](user_id)
    mentions = re.findall(r"@\[([^\]]+)\]\(([^)]+)\)", comment_content)
    if not mentions:
        return

    dedup_key = f"mention:{issue['issue_id']}:{author_user_id}:{hash(comment_content)}"
    if _is_duplicate(dedup_key):
        return

    slack_settings = await _get_slack_settings_cached()
    app_url = await _get_app_url(slack_settings)
    mentioned_names = [name for name, _ in mentions]
    mentioned_str = ", ".join(mentioned_names)

    link = _issue_link(app_url, issue["issue_key"])
    text = (
        f"Mention in Comment\n"
        f"[{issue['issue_key']}] {issue['title']}\n"
        f"Mentioned: {mentioned_str}\n"
        f"Comment by: {author_name}"
    )
    if link:
        text += f"\n{link}"
    await _send_webhook_message(text, slack_settings)

    # DM each mentioned user if they have a Slack mapping
    for name, user_id in mentions:
        if user_id == author_user_id:
            continue
        mapping = await settings_dal.get_slack_mapping_for_user(user_id)
        if mapping:
            dm_text = (
                f"You were mentioned in a comment\n"
                f"[{issue['issue_key']}] {issue['title']}\n"
                f"Comment by: {author_name}\n"
                f'"{comment_content[:200]}"'
            )
            if link:
                dm_text += f"\n{link}"
            await _send_dm(mapping["slack_user_id"], dm_text, slack_settings)


async def check_approaching_due_dates() -> None:
    """Check all issues for due dates approaching within 1 day and notify.

    This is called by the scheduler (once daily or more frequently).
    """
    settings = await settings_dal.get_slack_settings()
    if not settings or not settings.get("notifications_enabled", False):
        return
    webhook_url = settings.get("webhook_url", "").strip()
    if not webhook_url:
        return

    now = datetime.now(timezone.utc)
    tomorrow = now + timedelta(days=1)
    tomorrow_start = tomorrow.strftime("%Y-%m-%d")
    day_after_start = (tomorrow + timedelta(days=1)).strftime("%Y-%m-%d")

    # Match on a date range to handle dates stored with time components or timezone offsets
    from backend.database import get_issues_collection
    cursor = get_issues_collection().find(
        {
            "due_date": {"$gte": tomorrow_start, "$lt": day_after_start},
            "status": {"$nin": ["done"]},
        },
        {"_id": 0},
    )
    issues = await cursor.to_list(length=1000)

    for issue in issues:
        dedup_key = f"duedate:{issue['issue_id']}:{tomorrow_start}"
        if _is_duplicate(dedup_key):
            continue

        assignee_name = "Unassigned"
        if issue.get("assignee_id"):
            user = await users_dal.get_user_by_id(issue["assignee_id"])
            if user:
                assignee_name = user.get("name", "Unknown")

        app_url = (settings.get("app_url") or "").strip()
        link = _issue_link(app_url, issue["issue_key"])
        text = (
            f"Due Date Approaching\n"
            f"[{issue['issue_key']}] {issue['title']}\n"
            f"Due: {issue['due_date']} (tomorrow)\n"
            f"Assignee: {assignee_name}"
        )
        if link:
            text += f"\n{link}"
        await _send_webhook_message(text)

        # DM the assignee if mapped
        if issue.get("assignee_id"):
            mapping = await settings_dal.get_slack_mapping_for_user(issue["assignee_id"])
            if mapping:
                dm_text = (
                    f"Reminder: Your issue [{issue['issue_key']}] {issue['title']} "
                    f"is due tomorrow ({issue['due_date']})"
                )
                if link:
                    dm_text += f"\n{link}"
                await _send_dm(mapping["slack_user_id"], dm_text)
