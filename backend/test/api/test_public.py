"""Tests for public-facing endpoints (no auth required)."""
import pytest


class TestPublicMenu:
    """GET /api/v1/public/menu/{slug}"""

    async def test_returns_menu_for_valid_slug(self, client, branch, category, menu_item):
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["name"] == "Starters"
        assert len(data[0]["items"]) == 1
        assert data[0]["items"][0]["name"] == "Spring Rolls"

    async def test_404_for_invalid_slug(self, client):
        resp = await client.get("/api/v1/public/menu/nonexistent-slug")
        assert resp.status_code == 404

    async def test_404_for_inactive_branch(self, client, inactive_branch):
        resp = await client.get(f"/api/v1/public/menu/{inactive_branch.slug}")
        assert resp.status_code == 404

    async def test_resolves_thai_language(self, client, branch, category, menu_item):
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}?lang=th")
        assert resp.status_code == 200
        data = resp.json()
        assert data[0]["name"] == "อาหารเรียกน้ำย่อย"
        assert data[0]["items"][0]["name"] == "ปอเปี๊ยะทอด"

    async def test_falls_back_to_english_for_unsupported_lang(self, client, branch, category, menu_item):
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}?lang=xx")
        assert resp.status_code == 200
        data = resp.json()
        assert data[0]["name"] == "Starters"

    async def test_preview_mode_skips_analytics(self, client, branch, category, menu_item, mock_redis):
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}?preview=true")
        assert resp.status_code == 200
        # Redis rpush should NOT be called for analytics
        mock_redis.rpush.assert_not_called()

    async def test_normal_visit_logs_analytics(self, client, branch, category, menu_item, mock_redis):
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}")
        assert resp.status_code == 200
        mock_redis.rpush.assert_called_once()


class TestPublicBranch:
    """GET /api/v1/public/branch/{slug}"""

    async def test_returns_branch_branding(self, client, branch):
        resp = await client.get(f"/api/v1/public/branch/{branch.slug}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["name"] == "Main Branch"
        assert data["theme_color"] == "#7C3AED"
        assert data["slug"] == "test-branch"

    async def test_404_for_inactive_branch(self, client, inactive_branch):
        resp = await client.get(f"/api/v1/public/branch/{inactive_branch.slug}")
        assert resp.status_code == 404

    async def test_404_for_nonexistent_slug(self, client):
        resp = await client.get("/api/v1/public/branch/does-not-exist")
        assert resp.status_code == 404


class TestPublicItemView:
    """POST /api/v1/public/analytics/item-view"""

    async def test_accepts_valid_payload(self, client, branch, menu_item, mock_redis):
        resp = await client.post("/api/v1/public/analytics/item-view", json={
            "branch_id": str(branch.id),
            "item_id": str(menu_item.id),
            "visitor_id": "test-visitor",
            "session_id": "test-session",
            "language": "en",
        })
        assert resp.status_code == 204

    async def test_accepts_minimal_payload(self, client, branch, menu_item):
        resp = await client.post("/api/v1/public/analytics/item-view", json={
            "branch_id": str(branch.id),
            "item_id": str(menu_item.id),
        })
        assert resp.status_code == 204

    async def test_rejects_missing_required_fields(self, client):
        resp = await client.post("/api/v1/public/analytics/item-view", json={})
        assert resp.status_code == 422
