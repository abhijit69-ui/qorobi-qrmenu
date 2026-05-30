"""
Web Push notification delivery service.

Sends push notifications to all subscriptions for a given branch.
Uses pywebpush with VAPID authentication.
Non-fatal: errors are logged but never raise to callers.
"""
import asyncio
import json
import logging
import uuid
from functools import partial

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.push_subscription import PushSubscription
from app.core.config import settings

logger = logging.getLogger(__name__)


def _is_configured() -> bool:
    return bool(settings.VAPID_PRIVATE_KEY and settings.VAPID_PUBLIC_KEY and settings.VAPID_CLAIMS_EMAIL)


async def send_push_to_branch(
    db: AsyncSession,
    branch_id: uuid.UUID,
    title: str,
    body: str,
    url: str = "/orders",
) -> None:
    """Send a push notification to all subscriptions for a branch. Best-effort."""
    if not _is_configured():
        return

    result = await db.execute(
        select(PushSubscription).where(PushSubscription.branch_id == branch_id)
    )
    subscriptions = result.scalars().all()
    if not subscriptions:
        return

    # Import here to avoid import error if pywebpush not installed yet
    try:
        from pywebpush import webpush, WebPushException
    except ImportError:
        logger.warning("pywebpush not installed — push notifications disabled")
        return

    payload = json.dumps({"title": title, "body": body, "url": url})
    stale_ids: list[uuid.UUID] = []

    for sub in subscriptions:
        try:
            send = partial(
                webpush,
                subscription_info={
                    "endpoint": sub.endpoint,
                    "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
                },
                data=payload,
                vapid_private_key=settings.VAPID_PRIVATE_KEY,
                vapid_claims={"sub": f"mailto:{settings.VAPID_CLAIMS_EMAIL}"},
            )
            await asyncio.get_event_loop().run_in_executor(None, send)
        except WebPushException as e:
            status_code = e.response.status_code if e.response else None
            if status_code in (404, 410):
                # Subscription expired or unregistered — clean it up
                stale_ids.append(sub.id)
            else:
                logger.warning("Push failed for sub %s: %s", sub.id, e)
        except Exception as e:
            logger.warning("Push error for sub %s: %s", sub.id, e)

    if stale_ids:
        from sqlalchemy import delete
        from app.models.push_subscription import PushSubscription as PS
        await db.execute(delete(PS).where(PS.id.in_(stale_ids)))
        await db.commit()
