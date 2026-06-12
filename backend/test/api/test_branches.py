"""Tests for branch management endpoints."""
import pytest
from unittest.mock import patch
from app.core.plans import PlanFeatures


class TestBranchCRUD:
    """Branch creation and management."""

    async def test_create_branch(self, client, owner, business):
        resp = await client.post("/api/v1/branches", json={
            "name": "New Branch",
            "business_id": str(business.id),
            "theme_color": "#FF5733",
            "currency": "THB",
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"] == "New Branch"
        assert data["slug"].startswith("new-branch")
        assert data["slug_locked"] is False
        assert data["theme_color"] == "#FF5733"

    async def test_create_branch_generates_unique_slug(self, client, owner, business):
        await client.post("/api/v1/branches", json={
            "name": "Same Name",
            "business_id": str(business.id),
        })
        resp = await client.post("/api/v1/branches", json={
            "name": "Same Name",
            "business_id": str(business.id),
        })
        assert resp.status_code == 201
        # Second branch should get a suffixed slug
        assert resp.json()["slug"] == "same-name-2"

    async def test_list_branches(self, client, owner, business, branch):
        resp = await client.get(f"/api/v1/branches?business_id={business.id}")
        assert resp.status_code == 200
        assert len(resp.json()) >= 1


class TestSlugManagement:
    """Slug update and locking."""

    async def test_update_slug_valid(self, client, owner, business, branch):
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}/slug?business_id={business.id}&new_slug=my-new-slug"
        )
        assert resp.status_code == 200
        assert resp.json()["slug"] == "my-new-slug"

    async def test_update_slug_rejects_invalid_chars(self, client, owner, business, branch):
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}/slug?business_id={business.id}&new_slug=foo/bar"
        )
        assert resp.status_code == 400

    async def test_update_slug_rejects_too_short(self, client, owner, business, branch):
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}/slug?business_id={business.id}&new_slug=ab"
        )
        assert resp.status_code == 400

    async def test_update_slug_rejects_leading_hyphen(self, client, owner, business, branch):
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}/slug?business_id={business.id}&new_slug=-bad-slug"
        )
        assert resp.status_code == 400

    async def test_lock_slug(self, client, owner, business, branch):
        resp = await client.post(
            f"/api/v1/branches/{branch.id}/lock-slug?business_id={business.id}"
        )
        assert resp.status_code == 200
        assert resp.json()["slug_locked"] is True

    async def test_update_slug_rejected_after_lock(self, client, owner, business, branch):
        # Lock first
        await client.post(
            f"/api/v1/branches/{branch.id}/lock-slug?business_id={business.id}"
        )
        # Try to update
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}/slug?business_id={business.id}&new_slug=new-slug"
        )
        assert resp.status_code == 400


class TestWhatsAppConfig:
    """WhatsApp ordering configuration on branches."""

    async def test_save_and_retrieve_whatsapp_config(self, client, owner, business, branch):
        """Owner can enable WhatsApp ordering with a valid config."""
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}?business_id={business.id}",
            json={
                "whatsapp_config": {
                    "enabled": True,
                    "phone_number": "6281234567890",
                    "greeting": "Hi! Welcome to our restaurant",
                    "order_types": ["dine_in", "takeaway"],
                    "business_hours_enabled": False,
                    "business_hours": {},
                }
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        wa = data["whatsapp_config"]
        assert wa is not None
        assert wa["enabled"] is True
        assert wa["phone_number"] == "6281234567890"
        assert wa["greeting"] == "Hi! Welcome to our restaurant"
        assert wa["order_types"] == ["dine_in", "takeaway"]

    async def test_enabled_without_phone_returns_422(self, client, owner, business, branch):
        """enabled=True with an empty phone_number must be rejected."""
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}?business_id={business.id}",
            json={
                "whatsapp_config": {
                    "enabled": True,
                    "phone_number": "",
                }
            },
        )
        assert resp.status_code == 422

    async def test_invalid_phone_format_returns_422(self, client, owner, business, branch):
        """phone_number with non-digit characters must be rejected by the schema validator."""
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}?business_id={business.id}",
            json={
                "whatsapp_config": {
                    "enabled": True,
                    "phone_number": "+62-812-3456-7890",  # contains non-digits
                }
            },
        )
        assert resp.status_code == 422

    async def test_empty_order_types_returns_422(self, client, owner, business, branch):
        """order_types must contain at least one valid value."""
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}?business_id={business.id}",
            json={
                "whatsapp_config": {
                    "enabled": True,
                    "phone_number": "6281234567890",
                    "order_types": [],
                }
            },
        )
        assert resp.status_code == 422

    async def test_plan_gate_returns_402(self, client, owner, business, branch):
        """A plan without has_whatsapp_ordering must receive 402."""
        no_wa_features = PlanFeatures(
            branch_limit=1,
            item_limit=75,
            language_limit=3,
            has_whatsapp_ordering=False,
        )
        with patch("app.api.v1.endpoints.branches.features_for", return_value=no_wa_features):
            resp = await client.patch(
                f"/api/v1/branches/{branch.id}?business_id={business.id}",
                json={
                    "whatsapp_config": {
                        "enabled": True,
                        "phone_number": "6281234567890",
                    }
                },
            )
        assert resp.status_code == 402

    async def test_disabled_config_is_accepted(self, client, owner, business, branch):
        """enabled=False is always accepted without a phone number."""
        resp = await client.patch(
            f"/api/v1/branches/{branch.id}?business_id={business.id}",
            json={
                "whatsapp_config": {
                    "enabled": False,
                    "phone_number": "",
                }
            },
        )
        assert resp.status_code == 200
        # Disabled config is stripped from the public response
        assert resp.json()["whatsapp_config"] is None


class TestQRDownload:
    """QR code generation and slug auto-lock."""

    async def test_qr_png_download(self, client, owner, business, branch):
        resp = await client.get(
            f"/api/v1/branches/{branch.id}/qr/png?business_id={business.id}"
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "image/png"

    async def test_qr_svg_download(self, client, owner, business, branch):
        resp = await client.get(
            f"/api/v1/branches/{branch.id}/qr/svg?business_id={business.id}"
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "image/svg+xml"

    async def test_qr_download_locks_slug(self, client, owner, business, branch):
        assert branch.slug_locked is False
        await client.get(
            f"/api/v1/branches/{branch.id}/qr/png?business_id={business.id}"
        )
        # Verify slug is now locked
        resp = await client.get(
            f"/api/v1/branches/{branch.id}?business_id={business.id}"
        )
        assert resp.json()["slug_locked"] is True
