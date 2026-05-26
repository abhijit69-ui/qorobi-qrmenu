"""Integration tests for the Paddle webhook endpoint.

These tests exercise the full pipeline: HTTP route → signature verification →
JSON parsing → Redis idempotency → event dispatch. Redis is mocked so we can
control SET NX behavior to simulate first-delivery vs duplicate-retry.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import time
from unittest.mock import AsyncMock

import pytest

from app.core.config import settings


def _sign(body: bytes, secret: str | None = None) -> str:
    """Build a valid Paddle-Signature header for `body`."""
    secret = secret or settings.PADDLE_WEBHOOK_SECRET
    ts = int(time.time())
    signed = f"{ts}:{body.decode('utf-8')}".encode("utf-8")
    h1 = hmac.new(secret.encode("utf-8"), signed, hashlib.sha256).hexdigest()
    return f"ts={ts};h1={h1}"


def _make_event_body(event_id: str = "evt_test_001", event_type: str = "subscription.created") -> bytes:
    """Realistic Paddle event payload as raw bytes (no transformation)."""
    return json.dumps({
        "event_id": event_id,
        "event_type": event_type,
        "occurred_at": "2026-05-26T22:00:00Z",
        "notification_id": "ntf_test_001",
        "data": {
            "id": "sub_test_xyz",
            "status": "trialing",
            "customer_id": "ctm_test_abc",
            "items": [{"price": {"id": "pri_test_starter"}}],
            "custom_data": {"business_id": "00000000-0000-0000-0000-000000000001"},
        },
    }).encode("utf-8")


WEBHOOK_URL = "/api/v1/webhooks/paddle"


# ─── Signature verification flow ─────────────────────────────────────────────


class TestWebhookSignatureFlow:
    """Endpoint correctly accepts good signatures and rejects bad ones."""

    async def test_missing_signature_header_returns_401(self, client):
        body = _make_event_body()
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            # No paddle-signature header.
        })
        assert resp.status_code == 401
        assert resp.json()["detail"] == "Invalid signature"

    async def test_malformed_signature_header_returns_401(self, client):
        body = _make_event_body()
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": "this-is-garbage",
        })
        assert resp.status_code == 401

    async def test_signature_with_wrong_secret_returns_401(self, client):
        body = _make_event_body()
        bad_sig = _sign(body, secret="totally_wrong_secret")
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": bad_sig,
        })
        assert resp.status_code == 401

    async def test_tampered_body_returns_401(self, client):
        """Signature is computed against original body, but we send a
        modified body. Signature must fail."""
        original = _make_event_body()
        sig = _sign(original)
        tampered = original.replace(b'"trialing"', b'"active"')
        resp = await client.post(WEBHOOK_URL, content=tampered, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })
        assert resp.status_code == 401

    async def test_valid_signature_returns_200(self, client):
        body = _make_event_body()
        sig = _sign(body)
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["event_id"] == "evt_test_001"


# ─── Body validation (after signature) ───────────────────────────────────────


class TestWebhookBodyValidation:
    """After signature passes, the body must be valid JSON with required fields."""

    async def test_missing_event_id_returns_400(self, client):
        # Build a body with no event_id, sign it correctly, send.
        body = json.dumps({"event_type": "subscription.created", "data": {}}).encode("utf-8")
        sig = _sign(body)
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })
        assert resp.status_code == 400
        assert "event_id" in resp.json()["detail"].lower()

    async def test_missing_event_type_returns_400(self, client):
        body = json.dumps({"event_id": "evt_x", "data": {}}).encode("utf-8")
        sig = _sign(body)
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })
        assert resp.status_code == 400


# ─── Redis idempotency flow ──────────────────────────────────────────────────


class TestWebhookIdempotency:
    """Duplicate event_ids must be rejected via Redis SET NX."""

    async def test_first_delivery_acquires_lock_and_dispatches(self, client, mock_redis):
        """SET NX returns True → first delivery → dispatch runs, return 200 ok."""
        mock_redis.set = AsyncMock(return_value=True)

        body = _make_event_body("evt_first_001")
        sig = _sign(body)
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })

        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"

        # Lock acquired with the right key + TTL
        call = mock_redis.set.call_args
        assert call.args[0] == "paddle:event:evt_first_001"
        assert call.kwargs == {"nx": True, "ex": 86400}

    async def test_duplicate_delivery_returns_200_without_dispatching(self, client, mock_redis, monkeypatch):
        """SET NX returns False → duplicate → no dispatch, return 200 'duplicate'."""
        mock_redis.set = AsyncMock(return_value=False)

        # Spy on the dispatcher to confirm it was NOT called.
        from app.services import billing_service
        spy = AsyncMock()
        monkeypatch.setattr(billing_service, "dispatch_event", spy)

        body = _make_event_body("evt_dup_001")
        sig = _sign(body)
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })

        assert resp.status_code == 200
        assert resp.json()["status"] == "duplicate"
        spy.assert_not_called()

    async def test_handler_failure_releases_lock_and_500s(self, client, mock_redis, monkeypatch):
        """When dispatch raises, the lock is DELETEd and the response is 500.

        This is what makes Paddle's retry effective — without releasing the
        lock, the retry would be mistaken for a duplicate and silently dropped.

        Note: httpx's ASGITransport defaults to `raise_app_exceptions=True`,
        which means unhandled exceptions in handlers propagate to the test
        instead of becoming 500 responses. We assert on the RuntimeError
        propagation AND verify the lock-release side effect happened — both
        prove the behavior is correct.
        """
        mock_redis.set = AsyncMock(return_value=True)
        mock_redis.delete = AsyncMock(return_value=1)

        # Force the dispatcher to raise.
        from app.api.v1.endpoints import webhooks as webhooks_module
        async def boom(db, event):
            raise RuntimeError("simulated handler failure")
        monkeypatch.setattr(webhooks_module, "dispatch_event", boom)

        body = _make_event_body("evt_fail_001")
        sig = _sign(body)

        # ASGITransport propagates unhandled exceptions to the test caller.
        # In production the global exception handler catches this and returns
        # 500 — Paddle then retries. The behavior we actually care about is
        # the lock-release side effect, which we verify after the raise.
        with pytest.raises(RuntimeError, match="simulated handler failure"):
            await client.post(WEBHOOK_URL, content=body, headers={
                "content-type": "application/json",
                "paddle-signature": sig,
            })

        # Lock must have been released so retry can be processed.
        mock_redis.delete.assert_called_once_with("paddle:event:evt_fail_001")


# ─── End-to-end: signature + idempotency + dispatch ──────────────────────────


class TestWebhookEndToEnd:
    """Smoke test that the full pipeline reaches the dispatcher with the right payload."""

    async def test_dispatcher_receives_full_payload(self, client, monkeypatch):
        """When everything is valid, dispatch_event is called with the parsed event dict."""
        captured = []

        from app.api.v1.endpoints import webhooks as webhooks_module
        async def fake_dispatch(db, event):
            captured.append(event)
        monkeypatch.setattr(webhooks_module, "dispatch_event", fake_dispatch)

        body = _make_event_body(event_id="evt_e2e_001", event_type="subscription.trialing")
        sig = _sign(body)
        resp = await client.post(WEBHOOK_URL, content=body, headers={
            "content-type": "application/json",
            "paddle-signature": sig,
        })

        assert resp.status_code == 200
        assert len(captured) == 1
        assert captured[0]["event_id"] == "evt_e2e_001"
        assert captured[0]["event_type"] == "subscription.trialing"
        # `custom_data.business_id` survives JSON round-trip — Phase 3b will rely on this.
        assert captured[0]["data"]["custom_data"]["business_id"] == (
            "00000000-0000-0000-0000-000000000001"
        )
