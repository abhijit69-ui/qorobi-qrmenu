"""Tests for the Paddle webhook signature verifier and event dispatcher."""
from __future__ import annotations

import hashlib
import hmac
import time
from unittest.mock import AsyncMock

import pytest

from app.services.billing_service import (
    EVENT_HANDLERS,
    REPLAY_TOLERANCE_SECONDS,
    dispatch_event,
    verify_paddle_signature,
)


SECRET = "pdl_ntfset_test_supersecret"
"""Stable test secret. Real Paddle secrets are pdl_ntfset_<hex>; the prefix
isn't validated by the algorithm so any string works for HMAC tests."""


def _sign(body: bytes, *, ts: int | None = None, secret: str = SECRET) -> str:
    """Construct a valid Paddle-Signature header for a given body + timestamp.

    Used to assemble fixtures that the verifier should accept. Mirrors
    Paddle's algorithm exactly: HMAC-SHA256 of `<ts>:<body_str>`.
    """
    if ts is None:
        ts = int(time.time())
    signed = f"{ts}:{body.decode('utf-8')}".encode("utf-8")
    h1 = hmac.new(secret.encode("utf-8"), signed, hashlib.sha256).hexdigest()
    return f"ts={ts};h1={h1}"


# ─── Signature verifier ──────────────────────────────────────────────────────


class TestSignatureVerifier:
    """Unit tests for `verify_paddle_signature`. Pure function, no I/O."""

    def test_valid_signature_accepted(self):
        body = b'{"event_id":"evt_01","event_type":"subscription.created"}'
        header = _sign(body)
        assert verify_paddle_signature(body, header, SECRET) is True

    def test_tampered_body_rejected(self):
        original = b'{"event_id":"evt_01"}'
        tampered = b'{"event_id":"evt_HACKED"}'
        header = _sign(original)
        assert verify_paddle_signature(tampered, header, SECRET) is False

    def test_wrong_secret_rejected(self):
        body = b'{"event_id":"evt_01"}'
        header = _sign(body, secret="wrong_secret_pdl_ntfset_hostile")
        assert verify_paddle_signature(body, header, SECRET) is False

    def test_replay_old_timestamp_rejected(self):
        """An old timestamp = replay attack. Reject even with valid signature."""
        body = b'{"event_id":"evt_01"}'
        old_ts = int(time.time()) - 400  # 400s old, past 300s tolerance
        header = _sign(body, ts=old_ts)
        assert verify_paddle_signature(body, header, SECRET) is False

    def test_replay_far_future_timestamp_rejected(self):
        """A far-future timestamp is also suspicious — clock skew shouldn't
        exceed our tolerance window. Reject."""
        body = b'{"event_id":"evt_01"}'
        future_ts = int(time.time()) + 400  # 400s in future, past 300s tolerance
        header = _sign(body, ts=future_ts)
        assert verify_paddle_signature(body, header, SECRET) is False

    def test_widened_tolerance_allows_older_timestamp(self):
        """The tolerance_seconds parameter must actually take effect — used
        for local dev where clock drift can spike."""
        body = b'{"event_id":"evt_01"}'
        old_ts = int(time.time()) - 400  # 400s old — outside default 300s window
        header = _sign(body, ts=old_ts)
        # Default tolerance (300s): rejected
        assert verify_paddle_signature(body, header, SECRET) is False
        # Widened to 600s: accepted
        assert verify_paddle_signature(body, header, SECRET, tolerance_seconds=600) is True

    def test_missing_header_rejected(self):
        body = b'{"event_id":"evt_01"}'
        assert verify_paddle_signature(body, None, SECRET) is False
        assert verify_paddle_signature(body, "", SECRET) is False

    def test_malformed_header_rejected(self):
        body = b'{"event_id":"evt_01"}'
        # Single segment, no semicolon
        assert verify_paddle_signature(body, "ts=12345", SECRET) is False
        # No equals signs
        assert verify_paddle_signature(body, "garbage;more_garbage", SECRET) is False
        # Extra segments
        assert verify_paddle_signature(body, "ts=1;h1=2;extra=3", SECRET) is False
        # Wrong key names
        assert verify_paddle_signature(body, "timestamp=1;hash=abc", SECRET) is False

    def test_non_integer_timestamp_rejected(self):
        body = b'{"event_id":"evt_01"}'
        assert verify_paddle_signature(body, "ts=notanumber;h1=abc", SECRET) is False

    def test_empty_body_works_when_signed_correctly(self):
        """Edge case: an empty body is signable. Mostly defensive — Paddle
        always sends a body, but the algorithm shouldn't crash on b''."""
        body = b""
        header = _sign(body)
        assert verify_paddle_signature(body, header, SECRET) is True

    def test_unicode_body_handled(self):
        """Paddle event payloads can contain non-ASCII text (e.g. customer
        names). The body is decoded as UTF-8 before HMAC."""
        body = '{"customer":"José","emoji":"🍕"}'.encode("utf-8")
        header = _sign(body)
        assert verify_paddle_signature(body, header, SECRET) is True

    def test_replay_tolerance_constant_is_five_seconds(self):
        """Documented contract: tolerance is 5 minutes (300s) per Paddle's recommendation.
        If we ever change this, both Paddle's recommendations and this test must update together."""
        assert REPLAY_TOLERANCE_SECONDS == 300


# ─── Event dispatcher ────────────────────────────────────────────────────────


class TestEventRegistry:
    """The dispatch table must cover all 10 events the destination subscribes to.

    A missed event in the registry would silently drop webhook deliveries
    instead of processing them — this guards against typos.
    """

    EXPECTED_EVENTS = {
        # Subscription lifecycle (8)
        "subscription.created",
        "subscription.trialing",
        "subscription.activated",
        "subscription.updated",
        "subscription.past_due",
        "subscription.paused",
        "subscription.resumed",
        "subscription.canceled",
        # Transaction lifecycle (2)
        "transaction.completed",
        "transaction.payment_failed",
    }

    def test_all_subscribed_events_have_handlers(self):
        assert set(EVENT_HANDLERS.keys()) == self.EXPECTED_EVENTS

    def test_no_unexpected_handlers_registered(self):
        """If we accidentally register an event we didn't subscribe to in
        Paddle, it won't fire anyway — but it's a dead code smell. Asserting
        equality (above) covers this, but keeping a separate test makes the
        intent obvious."""
        unexpected = set(EVENT_HANDLERS.keys()) - self.EXPECTED_EVENTS
        assert unexpected == set(), f"Unexpected handlers: {unexpected}"


class TestDispatchEvent:
    """Behavior of `dispatch_event` — the central router."""

    async def test_known_event_calls_handler(self, monkeypatch):
        """When the event_type matches a registered handler, dispatch awaits it."""
        called_with: list[dict] = []

        async def fake_handler(db, event):
            called_with.append(event)

        monkeypatch.setitem(EVENT_HANDLERS, "subscription.created", fake_handler)

        event = {
            "event_id": "evt_test_1",
            "event_type": "subscription.created",
            "data": {"id": "sub_xyz"},
        }
        db = AsyncMock()
        await dispatch_event(db, event)

        assert len(called_with) == 1
        assert called_with[0] == event

    async def test_unknown_event_silently_dropped(self):
        """Paddle may add new events later. We log + skip rather than crash."""
        db = AsyncMock()
        # Should not raise.
        await dispatch_event(db, {
            "event_id": "evt_test_2",
            "event_type": "something.unknown",
            "data": {},
        })

    async def test_event_with_no_type_silently_dropped(self):
        """Defensive: if event_type is missing from payload, we don't blow up."""
        db = AsyncMock()
        await dispatch_event(db, {"event_id": "evt_test_3"})  # no event_type

    async def test_handler_exception_propagates(self, monkeypatch):
        """If a handler raises, dispatch must propagate so the webhook endpoint
        can release the idempotency lock and return 5xx for retry."""
        async def failing_handler(db, event):
            raise RuntimeError("simulated handler failure")

        monkeypatch.setitem(EVENT_HANDLERS, "subscription.canceled", failing_handler)

        db = AsyncMock()
        with pytest.raises(RuntimeError, match="simulated handler failure"):
            await dispatch_event(db, {
                "event_id": "evt_test_4",
                "event_type": "subscription.canceled",
                "data": {},
            })
