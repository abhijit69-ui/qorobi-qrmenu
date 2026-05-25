"""Tests for branch management endpoints."""
import pytest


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
