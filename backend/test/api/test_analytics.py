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
        assert "returning_visitors" in data
        assert "scans_last_7_days" in data
        assert "top_items" in data
        assert "total_item_views" in data
        assert "language_breakdown" in data

    async def test_empty_branch_returns_zeros(self, client, owner, branch):
        resp = await client.get(f"/api/v1/analytics/branch/{branch.id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_scans"] == 0
        assert data["unique_visitors"] == 0
        assert data["returning_visitors"] == 0
        assert data["total_item_views"] == 0
        assert data["scans_last_7_days"] == []
        assert data["top_items"] == []
        assert data["language_breakdown"] == []
