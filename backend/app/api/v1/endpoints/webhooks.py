"""Paddle webhook receiver.

Pipeline:

    POST /api/v1/webhooks/paddle
        ↓
    1. Read raw body (BEFORE any parsing — signature requires byte-exact body)
        ↓
    2. Verify Paddle-Signature HMAC
        ↓ (401 on failure)
    3. Parse JSON
        ↓ (400 on malformed)
    4. Redis SET NX on `paddle:event:{event_id}` (24h TTL)
        ↓ (200 "duplicate" if key exists)
    5. Dispatch to billing_service.dispatch_event
        ↓ (5xx on handler error → Paddle retries; lock released so retry can succeed)
    6. Return 200

Idempotency notes:
    - Paddle retries on any non-200 response, often within seconds.
    - The Redis SET NX with 24h TTL gives us at-most-once processing across
      retries. The 24h TTL bounds blast radius of crash-mid-process: a worker
      crash leaves the lock in place for up to 24h before Paddle's next retry
      can succeed. Lower bound by adjusting `IDEMPOTENCY_TTL_SECONDS` if your
      handlers are fast and crashes need quick recovery.
    - On handler exception, we DELETE the lock so Paddle's next retry isn't
      mistaken for a duplicate.
"""
from __future__ import annotations

import json
import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.dependencies import get_db
from app.core.redis import get_redis
from app.core import metrics
from app.services.billing_service import (
    dispatch_event,
    verify_paddle_signature,
)

router = APIRouter()
logger = logging.getLogger(__name__)

IDEMPOTENCY_TTL_SECONDS = 86400  # 24h — bounds crash-recovery delay
IDEMPOTENCY_KEY_PREFIX = "paddle:event:"


@router.post(
    "/paddle",
    status_code=status.HTTP_200_OK,
    summary="Paddle webhook receiver",
)
async def paddle_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    # ─── 1. Read raw body BEFORE any parsing ────────────────────────────
    # Even one whitespace difference invalidates the HMAC. FastAPI's
    # `request.body()` returns the bytes exactly as they arrived.
    raw_body: bytes = await request.body()
    signature_header: str | None = request.headers.get("paddle-signature")

    # ─── 2. Verify signature ─────────────────────────────────────────────
    if not verify_paddle_signature(
        raw_body=raw_body,
        signature_header=signature_header,
        secret=settings.PADDLE_WEBHOOK_SECRET,
    ):
        logger.warning(
            "Paddle webhook signature verification FAILED. "
            "Header=%r, body_size=%d",
            signature_header,
            len(raw_body),
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid signature",
        )

    # ─── 3. Parse JSON (signature already validated the bytes) ───────────
    try:
        payload: dict[str, Any] = json.loads(raw_body)
    except json.JSONDecodeError:
        logger.error("Paddle webhook had valid signature but malformed JSON")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Malformed JSON body",
        )

    event_id: str | None = payload.get("event_id")
    event_type: str | None = payload.get("event_type")

    if not event_id or not event_type:
        # Paddle always sends both. If they're missing, something's wrong upstream.
        logger.error(
            "Paddle event missing event_id or event_type: id=%r type=%r",
            event_id,
            event_type,
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing event_id or event_type",
        )

    # ─── 4. Idempotency via Redis SET NX ─────────────────────────────────
    # If the key already exists, this is a duplicate (Paddle retry of an event
    # we already processed). Return 200 so Paddle stops retrying, but skip work.
    redis = get_redis()
    key = f"{IDEMPOTENCY_KEY_PREFIX}{event_id}"
    lock_acquired = await redis.set(key, "1", nx=True, ex=IDEMPOTENCY_TTL_SECONDS)
    metrics.incr_redis()  # SET NX

    if not lock_acquired:
        logger.info(
            "Paddle webhook duplicate (already processed): event_id=%s type=%s",
            event_id,
            event_type,
        )
        return {"status": "duplicate", "event_id": event_id}

    # ─── 5. Dispatch to handler ──────────────────────────────────────────
    # On any handler exception, release the idempotency lock so Paddle's retry
    # can be processed. Then re-raise so we return 5xx and Paddle does retry.
    logger.info(
        "Paddle webhook accepted: event_id=%s type=%s",
        event_id,
        event_type,
    )
    try:
        await dispatch_event(db, payload)
    except Exception:
        # Release lock so the retry isn't mistaken for a duplicate.
        # Best-effort delete — if Redis is down here we'll just wait out
        # the 24h TTL, no data corruption either way.
        try:
            await redis.delete(key)
        except Exception:
            logger.exception(
                "Failed to release idempotency lock after handler error: key=%s",
                key,
            )
        # Re-raise so the global exception handler returns 500 and Paddle retries.
        raise

    return {"status": "ok", "event_id": event_id}
