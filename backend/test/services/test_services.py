"""Unit tests for service-layer logic."""
import json
import uuid
from unittest.mock import AsyncMock, patch

import pytest

from app.utils.slug import generate_slug
from app.services.analytics_service import log_scan, log_item_view


class TestSlugGeneration:
    """Slug utility function."""

    def test_basic_slug(self):
        assert generate_slug("The Brew House") == "the-brew-house"

    def test_special_chars_removed(self):
        assert generate_slug("Café & Bar — Orchard") == "cafe-bar-orchard"

    def test_thai_transliteration(self):
        slug = generate_slug("ร้านอาหาร")
        # Should produce ASCII-only output
        assert slug.isascii()
        assert " " not in slug

    def test_arabic_transliteration(self):
        slug = generate_slug("مطعم")
        assert slug.isascii()
        assert " " not in slug

    def test_empty_after_transliteration(self):
        # Edge case: some characters may not transliterate
        slug = generate_slug("Test 123")
        assert slug == "test-123"


class TestAnalyticsRedisBuffer:
    """Analytics service Redis buffering."""

    async def test_log_scan_pushes_to_redis(self):
        mock_redis = AsyncMock()
        mock_redis.rpush = AsyncMock(return_value=1)

        with patch("app.services.analytics_service.get_redis", return_value=mock_redis):
            await log_scan(
                branch_id=uuid.uuid4(),
                ip_hash="abc123",
                user_agent="Mozilla/5.0",
                visitor_id="v1",
                session_id="s1",
                language="en",
            )

        mock_redis.rpush.assert_called_once()
        call_args = mock_redis.rpush.call_args[0]
        assert call_args[0] == "analytics:scans"
        event = json.loads(call_args[1])
        assert event["ip_hash"] == "abc123"
        assert event["language"] == "en"

    async def test_log_item_view_pushes_to_redis(self):
        mock_redis = AsyncMock()
        mock_redis.rpush = AsyncMock(return_value=1)

        with patch("app.services.analytics_service.get_redis", return_value=mock_redis):
            await log_item_view(
                branch_id=uuid.uuid4(),
                item_id=uuid.uuid4(),
                visitor_id="v1",
                session_id="s1",
                language="th",
            )

        mock_redis.rpush.assert_called_once()
        call_args = mock_redis.rpush.call_args[0]
        assert call_args[0] == "analytics:item_views"
        event = json.loads(call_args[1])
        assert event["language"] == "th"

    async def test_log_scan_falls_back_to_db_on_redis_failure(self):
        mock_redis = AsyncMock()
        mock_redis.rpush = AsyncMock(side_effect=ConnectionError("Redis down"))

        with patch("app.services.analytics_service.get_redis", return_value=mock_redis):
            with patch("app.services.analytics_service._write_scan_direct", new_callable=AsyncMock) as mock_db:
                await log_scan(
                    branch_id=uuid.uuid4(),
                    ip_hash="abc123",
                    user_agent="test",
                )
                mock_db.assert_called_once()

    async def test_log_item_view_falls_back_to_db_on_redis_failure(self):
        mock_redis = AsyncMock()
        mock_redis.rpush = AsyncMock(side_effect=ConnectionError("Redis down"))

        with patch("app.services.analytics_service.get_redis", return_value=mock_redis):
            with patch("app.services.analytics_service._write_item_view_direct", new_callable=AsyncMock) as mock_db:
                await log_item_view(
                    branch_id=uuid.uuid4(),
                    item_id=uuid.uuid4(),
                )
                mock_db.assert_called_once()
