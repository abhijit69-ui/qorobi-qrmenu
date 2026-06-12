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

    async def test_preview_param_is_accepted(self, client, branch, category, menu_item):
        """The frontend still sends ?preview=1 for backward compat; the backend
        ignores unknown query params and just returns the menu."""
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}?preview=1")
        assert resp.status_code == 200

    async def test_menu_endpoint_does_not_log_analytics(self, client, branch, category, menu_item, mock_redis):
        """Scan analytics moved to client-side beacon (POST /analytics/scan).
        The menu endpoint must not push to Redis on its own anymore — otherwise
        we'd double-count, and the row would have Vercel's IP/UA instead of
        the customer's."""
        resp = await client.get(f"/api/v1/public/menu/{branch.slug}")
        assert resp.status_code == 200
        mock_redis.rpush.assert_not_called()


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

    async def test_whatsapp_config_included_when_enabled(self, client, branch, db_session):
        """Public branch response exposes whatsapp_config when enabled=True."""
        from app.models.branch import Branch as BranchModel
        from sqlalchemy import select
        result = await db_session.execute(
            select(BranchModel).where(BranchModel.id == branch.id)
        )
        br = result.scalar_one()
        br.whatsapp_config = {
            "enabled": True,
            "phone_number": "6281234567890",
            "greeting": "Hello!",
            "order_types": ["dine_in", "takeaway"],
            "business_hours_enabled": False,
            "business_hours": {},
        }
        await db_session.commit()

        resp = await client.get(f"/api/v1/public/branch/{branch.slug}")
        assert resp.status_code == 200
        wa = resp.json()["whatsapp_config"]
        assert wa is not None
        assert wa["enabled"] is True
        assert wa["phone_number"] == "6281234567890"
        assert wa["order_types"] == ["dine_in", "takeaway"]

    async def test_whatsapp_config_omitted_when_disabled(self, client, branch, db_session):
        """Public branch response returns null for whatsapp_config when enabled=False."""
        from app.models.branch import Branch as BranchModel
        from sqlalchemy import select
        result = await db_session.execute(
            select(BranchModel).where(BranchModel.id == branch.id)
        )
        br = result.scalar_one()
        br.whatsapp_config = {
            "enabled": False,
            "phone_number": "6281234567890",
            "greeting": "",
            "order_types": ["dine_in"],
            "business_hours_enabled": False,
            "business_hours": {},
        }
        await db_session.commit()

        resp = await client.get(f"/api/v1/public/branch/{branch.slug}")
        assert resp.status_code == 200
        assert resp.json()["whatsapp_config"] is None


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



class TestScanBeacon:
    """POST /api/v1/public/analytics/scan — client-side scan beacon."""

    async def test_accepts_full_payload_and_pushes_to_redis(
        self, client, branch, mock_redis
    ):
        resp = await client.post(
            "/api/v1/public/analytics/scan",
            json={
                "branch_id": str(branch.id),
                "visitor_id": "vis-1",
                "session_id": "sess-1",
                "language": "en",
                "referrer": "https://example.com/some-page",
            },
            headers={"User-Agent": "TestBrowser/1.0", "X-Forwarded-For": "203.0.113.7"},
        )
        assert resp.status_code == 204
        mock_redis.rpush.assert_called_once()

        # Inspect the JSON payload that was pushed to Redis.
        import json
        args, _ = mock_redis.rpush.call_args
        key, raw = args
        assert key == "analytics:scans"
        event = json.loads(raw)
        assert event["branch_id"] == str(branch.id)
        assert event["visitor_id"] == "vis-1"
        assert event["session_id"] == "sess-1"
        assert event["language"] == "en"
        assert event["referrer"] == "https://example.com/some-page"
        # User-Agent comes from the actual request, NOT from the payload.
        assert event["user_agent"] == "TestBrowser/1.0"
        # ip_hash is derived from x-forwarded-for; we don't assert the exact
        # hash but it should be set, non-empty, and not equal to the raw IP.
        assert event["ip_hash"]
        assert event["ip_hash"] != "203.0.113.7"

    async def test_accepts_minimal_payload(self, client, branch, mock_redis):
        resp = await client.post(
            "/api/v1/public/analytics/scan",
            json={"branch_id": str(branch.id)},
        )
        assert resp.status_code == 204
        mock_redis.rpush.assert_called_once()

    async def test_404_for_unknown_branch(self, client, mock_redis):
        import uuid
        resp = await client.post(
            "/api/v1/public/analytics/scan",
            json={"branch_id": str(uuid.uuid4())},
        )
        assert resp.status_code == 404
        # Must not log a scan for a branch that does not exist.
        mock_redis.rpush.assert_not_called()

    async def test_404_for_inactive_branch(self, client, inactive_branch, mock_redis):
        resp = await client.post(
            "/api/v1/public/analytics/scan",
            json={"branch_id": str(inactive_branch.id)},
        )
        assert resp.status_code == 404
        mock_redis.rpush.assert_not_called()

    async def test_rejects_missing_branch_id(self, client):
        resp = await client.post(
            "/api/v1/public/analytics/scan",
            json={"language": "en"},
        )
        assert resp.status_code == 422
