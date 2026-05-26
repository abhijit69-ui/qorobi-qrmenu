"""Tests for analytics dashboard endpoint."""
import pytest


class TestAnalyticsDashboard:
    """GET /api/v1/analytics/branch/{id}"""

    async def test_returns_dashboard_structure(self, client, owner, branch):
        resp = await client.get(f"/api/v1/analytics/branch/{branch.id}")
        assert resp.status_code == 200
        data = resp.json()
        assert "total_scans" in data
        assert "unique_visitors" in data
        assert "scans_by_period" in data
        assert "top_items" in data
        assert "total_item_views" in data
        assert "days" in data

    async def test_empty_branch_returns_zeros(self, client, owner, branch):
        resp = await client.get(f"/api/v1/analytics/branch/{branch.id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_scans"] == 0
        assert data["unique_visitors"] == 0
        assert data["total_item_views"] == 0
        assert data["scans_by_period"] == []
        assert data["top_items"] == []
        assert data["days"] == 7

    async def test_advanced_fields_present_for_growth_plan(self, client, owner, branch):
        """Growth plan (fixture default) gets advanced analytics."""
        resp = await client.get(f"/api/v1/analytics/branch/{branch.id}")
        data = resp.json()
        # Growth plan has has_advanced_analytics=True
        assert data["returning_visitors"] is not None
        assert data["language_breakdown"] is not None
        assert data["peak_hours"] is not None
        assert data["referrer_breakdown"] is not None

    async def test_days_param_accepted(self, client, owner, branch):
        resp = await client.get(f"/api/v1/analytics/branch/{branch.id}?days=30")
        assert resp.status_code == 200
        assert resp.json()["days"] == 30
