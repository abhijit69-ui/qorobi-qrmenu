"""Tests for subscription write gates (Phase 2).

Verifies that write endpoints return 402 when the business subscription is
inactive (canceled, paused, incomplete) and pass through when active/trialing.
Read-only endpoints must remain accessible regardless of subscription state.
"""
from __future__ import annotations

import uuid

import pytest

from app.models.business import Business, SubscriptionStatus


# ─── Branches write gate ─────────────────────────────────────────────────────


class TestBranchWriteGate:

    async def test_create_branch_blocked_when_canceled(self, client, owner, business, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        resp = await client.post("/api/v1/branches", json={
            "business_id": str(business.id),
            "name": "New Branch",
        })
        assert resp.status_code == 402

    async def test_create_branch_blocked_when_paused(self, client, owner, business, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.paused
        await db_session.commit()

        resp = await client.post("/api/v1/branches", json={
            "business_id": str(business.id),
            "name": "New Branch",
        })
        assert resp.status_code == 402

    async def test_create_branch_blocked_when_incomplete(self, client, owner, business, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        await db_session.commit()

        resp = await client.post("/api/v1/branches", json={
            "business_id": str(business.id),
            "name": "New Branch",
        })
        assert resp.status_code == 402

    async def test_create_branch_allowed_when_active(self, client, owner, business):
        """Active subscription → passes gate (may still hit branch limit)."""
        resp = await client.post("/api/v1/branches", json={
            "business_id": str(business.id),
            "name": "New Branch",
        })
        # 201 = created, or 403 = branch limit hit. Either means gate passed.
        assert resp.status_code in (201, 403)

    async def test_create_branch_allowed_when_trialing(self, client, owner, business, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.trialing
        await db_session.commit()

        resp = await client.post("/api/v1/branches", json={
            "business_id": str(business.id),
            "name": "New Branch",
        })
        assert resp.status_code in (201, 403)

    async def test_list_branches_allowed_when_canceled(self, client, owner, business, db_session):
        """Read-only endpoint must work regardless of subscription state."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        resp = await client.get(f"/api/v1/branches?business_id={business.id}")
        assert resp.status_code == 200


# ─── Menu write gates ────────────────────────────────────────────────────────


class TestMenuWriteGate:

    async def test_create_category_blocked_when_canceled(self, client, owner, business, branch, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        resp = await client.post(f"/api/v1/menu/branch/{branch.id}/categories", json={
            "branch_id": str(branch.id),
            "name": {"en": "Desserts"},
        })
        assert resp.status_code == 402

    async def test_create_category_allowed_when_active(self, client, owner, business, branch):
        resp = await client.post(f"/api/v1/menu/branch/{branch.id}/categories", json={
            "branch_id": str(branch.id),
            "name": {"en": "Desserts"},
        })
        assert resp.status_code == 201

    async def test_update_category_blocked_when_paused(self, client, owner, business, branch, category, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.paused
        await db_session.commit()

        resp = await client.patch(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}",
            json={"name": {"en": "Updated"}},
        )
        assert resp.status_code == 402

    async def test_delete_category_blocked_when_incomplete(self, client, owner, business, branch, category, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.incomplete
        await db_session.commit()

        resp = await client.delete(f"/api/v1/menu/branch/{branch.id}/categories/{category.id}")
        assert resp.status_code == 402

    async def test_create_item_blocked_when_canceled(self, client, owner, business, branch, category, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={"category_id": str(category.id), "name": {"en": "Cake"}, "price": "5.00"},
        )
        assert resp.status_code == 402

    async def test_toggle_item_blocked_when_canceled(self, client, owner, business, branch, category, menu_item, db_session):
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items/{menu_item.id}/toggle"
        )
        assert resp.status_code == 402

    async def test_read_endpoints_allowed_when_canceled(self, client, owner, business, branch, db_session):
        """Read-only menu endpoints must work regardless of subscription state."""
        biz = await db_session.get(Business, business.id)
        biz.subscription_status = SubscriptionStatus.canceled
        await db_session.commit()

        # Full menu
        resp = await client.get(f"/api/v1/menu/branch/{branch.id}")
        assert resp.status_code == 200

        # List categories
        resp = await client.get(f"/api/v1/menu/branch/{branch.id}/categories")
        assert resp.status_code == 200
