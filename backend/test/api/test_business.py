"""Tests for business management and subscription enforcement."""
import uuid
import pytest
from app.models.business import SubscriptionPlan, SubscriptionStatus


class TestBusinessCRUD:
    """Business creation and management."""

    async def test_create_business(self, client, owner):
        """A freshly created business starts with no plan and `incomplete` status.

        The owner must complete Paddle checkout to populate plan + status; this
        is enforced by the webhook handler (Phase 3b) and gates downstream
        write operations (Phase 2).
        """
        resp = await client.post("/api/v1/businesses", json={"name": "My Restaurant"})
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"] == "My Restaurant"
        assert data["subscription_plan"] is None
        assert data["subscription_status"] == "incomplete"
        assert data["billing_cycle"] is None
        assert data["branch_limit"] == 0
        assert data["cancel_at_period_end"] is False

    async def test_list_businesses(self, client, owner, business):
        resp = await client.get("/api/v1/businesses")
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    async def test_get_business(self, client, owner, business):
        resp = await client.get(f"/api/v1/businesses/{business.id}")
        assert resp.status_code == 200
        assert resp.json()["name"] == "Test Restaurant"

    async def test_update_business(self, client, owner, business):
        resp = await client.patch(
            f"/api/v1/businesses/{business.id}",
            json={"name": "Updated Name"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Updated Name"


class TestBranchLimit:
    """Subscription plan branch limit enforcement."""

    async def test_allows_branch_within_limit(self, client, owner, business):
        # Growth plan allows 3 branches
        resp = await client.post("/api/v1/branches", json={
            "name": "Branch 1",
            "business_id": str(business.id),
        })
        assert resp.status_code == 201

    async def test_rejects_branch_over_limit(self, client, owner, db_session):
        """Starter plan allows only 1 branch."""
        from app.models.business import Business

        biz = Business(
            id=uuid.uuid4(),
            owner_id=owner.id,
            name="Starter Biz",
            subscription_plan=SubscriptionPlan.starter,
            subscription_status=SubscriptionStatus.active,
        )
        db_session.add(biz)
        await db_session.commit()
        await db_session.refresh(biz)

        # Create first branch (allowed)
        resp = await client.post("/api/v1/branches", json={
            "name": "First",
            "business_id": str(biz.id),
        })
        assert resp.status_code == 201

        # Second branch should be rejected
        resp = await client.post("/api/v1/branches", json={
            "name": "Second",
            "business_id": str(biz.id),
        })
        assert resp.status_code == 403

    async def test_rejects_branch_when_subscription_inactive(self, client, owner, db_session):
        """Canceled subscription cannot create branches."""
        from app.models.business import Business

        biz = Business(
            id=uuid.uuid4(),
            owner_id=owner.id,
            name="Canceled Biz",
            subscription_plan=SubscriptionPlan.growth,
            subscription_status=SubscriptionStatus.canceled,
        )
        db_session.add(biz)
        await db_session.commit()
        await db_session.refresh(biz)

        resp = await client.post("/api/v1/branches", json={
            "name": "New Branch",
            "business_id": str(biz.id),
        })
        assert resp.status_code == 402
