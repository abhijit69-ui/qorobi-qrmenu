"""Integration tests for billing endpoints (Phase 4a).

Tests exercise GET /me/billing and POST /me/billing/checkout with mocked
Paddle REST API calls (httpx is patched so no real network traffic).
"""
from __future__ import annotations

import uuid
from unittest.mock import AsyncMock, patch, MagicMock

import pytest

from app.models.business import Business, SubscriptionPlan, SubscriptionStatus, BillingCycle


BILLING_URL = "/api/v1/me/billing"
CHECKOUT_URL = "/api/v1/me/billing/checkout"


# ─── GET /me/billing ─────────────────────────────────────────────────────────


class TestGetBilling:

    async def test_returns_subscription_state(self, client, owner, business):
        resp = await client.get(BILLING_URL)
        assert resp.status_code == 200
        data = resp.json()
        assert data["subscription_plan"] == "growth"
        assert data["subscription_status"] == "active"
        assert data["cancel_at_period_end"] is False

    async def test_returns_null_portal_url_when_no_customer_id(self, client, owner, business):
        """No paddle_customer_id → portal URL is null (pre-checkout state)."""
        resp = await client.get(BILLING_URL)
        assert resp.status_code == 200
        assert resp.json()["customer_portal_url"] is None

    async def test_returns_portal_url_when_customer_id_exists(self, client, owner, business, db_session):
        """When paddle_customer_id is set, we call Paddle API for portal URL."""
        # Set paddle_customer_id on the business
        biz = await db_session.get(Business, business.id)
        biz.paddle_customer_id = "ctm_test_123"
        await db_session.commit()

        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "data": {
                "urls": {
                    "general": {"overview": "https://portal.paddle.com/test"}
                }
            }
        }

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.return_value = mock_response
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            resp = await client.get(BILLING_URL)

        assert resp.status_code == 200
        assert resp.json()["customer_portal_url"] == "https://portal.paddle.com/test"

    async def test_404_when_no_business(self, client, owner):
        """Owner with no business gets 404."""
        resp = await client.get(BILLING_URL)
        assert resp.status_code == 404


# ─── POST /me/billing/checkout ───────────────────────────────────────────────


class TestCreateCheckout:

    async def test_creates_transaction_for_incomplete_business(self, client, owner, db_session, business):
        """Incomplete business can start checkout."""
        # Set business to incomplete (pre-checkout state)
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        await db_session.commit()

        mock_response = MagicMock()
        mock_response.status_code = 201
        mock_response.json.return_value = {
            "data": {"id": "txn_test_abc123"}
        }

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.return_value = mock_response
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_test_growth_monthly"})

        assert resp.status_code == 200
        assert resp.json()["transaction_id"] == "txn_test_abc123"

    async def test_sends_custom_data_with_business_id(self, client, owner, db_session, business):
        """The Paddle API call must include custom_data.business_id."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        await db_session.commit()

        mock_response = MagicMock()
        mock_response.status_code = 201
        mock_response.json.return_value = {"data": {"id": "txn_test_xyz"}}

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.return_value = mock_response
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})

            # Verify the request body sent to Paddle
            call_args = mock_client.post.call_args
            sent_body = call_args.kwargs.get("json") or call_args[1].get("json")
            assert sent_body["custom_data"]["business_id"] == str(business.id)

    async def test_reuses_existing_paddle_customer_id(self, client, owner, db_session, business):
        """If business already has a paddle_customer_id, pass it to Paddle."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        biz.paddle_customer_id = "ctm_existing_456"
        await db_session.commit()

        mock_response = MagicMock()
        mock_response.status_code = 201
        mock_response.json.return_value = {"data": {"id": "txn_test_reuse"}}

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.return_value = mock_response
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})

            call_args = mock_client.post.call_args
            sent_body = call_args.kwargs.get("json") or call_args[1].get("json")
            assert sent_body["customer_id"] == "ctm_existing_456"
            assert "customer" not in sent_body

    async def test_409_when_already_active(self, client, owner, business):
        """Active subscription → 409, use portal instead."""
        resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})
        assert resp.status_code == 409

    async def test_409_when_trialing(self, client, owner, db_session, business):
        """Trialing subscription → 409, already subscribed."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.trialing
        await db_session.commit()

        resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})
        assert resp.status_code == 409

    async def test_allows_checkout_when_canceled(self, client, owner, db_session, business):
        """Canceled business can re-subscribe via new checkout."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        mock_response = MagicMock()
        mock_response.status_code = 201
        mock_response.json.return_value = {"data": {"id": "txn_resubscribe"}}

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.return_value = mock_response
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})

        assert resp.status_code == 200
        assert resp.json()["transaction_id"] == "txn_resubscribe"

    async def test_502_when_paddle_api_fails(self, client, owner, db_session, business):
        """Paddle API error → 502 to frontend."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        await db_session.commit()

        mock_response = MagicMock()
        mock_response.status_code = 400
        mock_response.text = '{"error": "invalid_price"}'

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.return_value = mock_response
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_bad"})

        assert resp.status_code == 502

    async def test_502_when_paddle_network_error(self, client, owner, db_session, business):
        """Network timeout → 502."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        await db_session.commit()

        import httpx as httpx_lib

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_client_cls:
            mock_client = AsyncMock()
            mock_client.post.side_effect = httpx_lib.ConnectTimeout("timeout")
            mock_client.__aenter__ = AsyncMock(return_value=mock_client)
            mock_client.__aexit__ = AsyncMock(return_value=False)
            mock_client_cls.return_value = mock_client

            resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})

        assert resp.status_code == 502

    async def test_creates_stub_business_when_none_exists(self, client, owner):
        """Owner with no business gets a stub created; checkout proceeds normally."""
        mock_response = MagicMock()
        mock_response.status_code = 201
        mock_response.json.return_value = {"data": {"id": "txn_stub"}}
        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_cls:
            mock_http = AsyncMock()
            mock_http.__aenter__ = AsyncMock(return_value=mock_http)
            mock_http.__aexit__ = AsyncMock(return_value=False)
            mock_http.post = AsyncMock(return_value=mock_response)
            mock_cls.return_value = mock_http
            resp = await client.post(CHECKOUT_URL, json={"price_id": "pri_test"})
        assert resp.status_code == 200
        assert resp.json()["transaction_id"] == "txn_stub"



CHANGE_PLAN_URL = "/api/v1/me/billing/change-plan"


class TestChangePlan:

    async def _mock_patch_success(self):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"data": {"id": "sub_test"}}
        return mock_response

    async def test_trialing_returns_409(self, client, owner, db_session, business):
        """Paddle forbids item swaps (price_id changes) on trialing subscriptions.
        The endpoint blocks this before calling Paddle — trial users must use the portal."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.trialing
        biz.paddle_subscription_id = "sub_trial_123"
        await db_session.commit()

        resp = await client.post(CHANGE_PLAN_URL, json={"price_id": "pri_pro_monthly"})
        assert resp.status_code == 409
        assert "portal" in resp.json()["detail"].lower()

    async def test_active_uses_prorated_immediately(self, client, owner, db_session, business):
        """Active subscription uses prorated_immediately."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.active
        biz.paddle_subscription_id = "sub_active_456"
        await db_session.commit()

        mock_response = await self._mock_patch_success()

        with patch("app.api.v1.endpoints.billing.httpx.AsyncClient") as mock_cls:
            mock_http = AsyncMock()
            mock_http.patch = AsyncMock(return_value=mock_response)
            mock_http.__aenter__ = AsyncMock(return_value=mock_http)
            mock_http.__aexit__ = AsyncMock(return_value=False)
            mock_cls.return_value = mock_http

            resp = await client.post(CHANGE_PLAN_URL, json={"price_id": "pri_starter_monthly"})

        assert resp.status_code == 200
        call_body = mock_http.patch.call_args.kwargs.get("json") or mock_http.patch.call_args[1]["json"]
        assert call_body["proration_billing_mode"] == "prorated_immediately"

    async def test_409_when_no_active_subscription(self, client, owner, db_session, business):
        """Canceled/incomplete subscription cannot change plan."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        resp = await client.post(CHANGE_PLAN_URL, json={"price_id": "pri_pro_monthly"})
        assert resp.status_code == 409

    async def test_409_when_no_paddle_subscription_id(self, client, owner, db_session, business):
        """Active status but paddle_subscription_id not yet set → 409."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.active
        biz.paddle_subscription_id = None
        await db_session.commit()

        resp = await client.post(CHANGE_PLAN_URL, json={"price_id": "pri_pro_monthly"})
        assert resp.status_code == 409
