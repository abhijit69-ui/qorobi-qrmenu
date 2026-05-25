"""Tests for authentication and ownership isolation."""
import uuid
import pytest
from app.core.dependencies import get_current_owner
from app.main import app


class TestAuthMe:
    """POST /api/v1/auth/me"""

    async def test_returns_owner_profile(self, client, owner):
        resp = await client.post("/api/v1/auth/me")
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == "test@qorobi.io"
        assert data["clerk_user_id"] == "clerk_test_user_123"
        assert data["full_name"] == "Test Owner"


class TestAuthRequired:
    """Protected endpoints must reject unauthenticated requests."""

    async def test_businesses_requires_auth(self, client):
        # Save and remove the auth override
        saved = app.dependency_overrides.pop(get_current_owner, None)
        try:
            resp = await client.get("/api/v1/businesses")
            assert resp.status_code in (401, 403)
        finally:
            if saved:
                app.dependency_overrides[get_current_owner] = saved

    async def test_menu_requires_auth(self, client):
        saved = app.dependency_overrides.pop(get_current_owner, None)
        try:
            resp = await client.get(f"/api/v1/menu/branch/{uuid.uuid4()}")
            assert resp.status_code in (401, 403)
        finally:
            if saved:
                app.dependency_overrides[get_current_owner] = saved


class TestOwnershipIsolation:
    """Owners cannot access other owners' resources."""

    async def test_cannot_access_other_owners_business(self, client, owner, other_owner, db_session):
        from app.models.business import Business, SubscriptionPlan, SubscriptionStatus

        other_biz = Business(
            id=uuid.uuid4(),
            owner_id=other_owner.id,
            name="Other Biz",
            subscription_plan=SubscriptionPlan.starter,
            subscription_status=SubscriptionStatus.active,
        )
        db_session.add(other_biz)
        await db_session.commit()
        await db_session.refresh(other_biz)

        resp = await client.get(f"/api/v1/businesses/{other_biz.id}")
        assert resp.status_code == 404

    async def test_cannot_access_other_owners_branch_menu(self, client, owner, other_owner, db_session):
        from app.models.business import Business, SubscriptionPlan, SubscriptionStatus
        from app.models.branch import Branch

        biz = Business(
            id=uuid.uuid4(),
            owner_id=other_owner.id,
            name="Other Biz",
            subscription_plan=SubscriptionPlan.starter,
            subscription_status=SubscriptionStatus.active,
        )
        db_session.add(biz)
        await db_session.commit()
        await db_session.refresh(biz)

        br = Branch(
            id=uuid.uuid4(),
            business_id=biz.id,
            name="Other Branch",
            slug="other-branch",
            theme_color="#000000",
            is_active=True,
        )
        db_session.add(br)
        await db_session.commit()
        await db_session.refresh(br)

        resp = await client.get(f"/api/v1/menu/branch/{br.id}")
        assert resp.status_code == 404
