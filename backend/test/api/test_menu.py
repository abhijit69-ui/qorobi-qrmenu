"""Tests for menu CRUD operations (categories + items)."""
import uuid
import pytest


class TestCategoryCRUD:
    """Category management endpoints."""

    async def test_create_category_requires_english_name(self, client, owner, branch):
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories",
            json={"name": {"th": "อาหาร"}},
        )
        assert resp.status_code == 422

    async def test_create_category_success(self, client, owner, branch):
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories",
            json={"branch_id": str(branch.id), "name": {"en": "Mains", "th": "อาหารจานหลัก"}},
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"]["en"] == "Mains"
        assert data["display_order"] == 0

    async def test_create_second_category_increments_order(self, client, owner, branch):
        await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories",
            json={"branch_id": str(branch.id), "name": {"en": "First"}},
        )
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories",
            json={"branch_id": str(branch.id), "name": {"en": "Second"}},
        )
        assert resp.status_code == 201
        assert resp.json()["display_order"] == 1

    async def test_update_category_partial(self, client, owner, branch, category):
        resp = await client.patch(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}",
            json={"is_active": False},
        )
        assert resp.status_code == 200
        assert resp.json()["is_active"] is False
        # Name should remain unchanged
        assert resp.json()["name"]["en"] == "Starters"

    async def test_delete_category(self, client, owner, branch, category):
        resp = await client.delete(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}"
        )
        assert resp.status_code == 204

    async def test_reorder_categories(self, client, owner, branch):
        # Create two categories
        r1 = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories",
            json={"branch_id": str(branch.id), "name": {"en": "A"}},
        )
        r2 = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories",
            json={"branch_id": str(branch.id), "name": {"en": "B"}},
        )
        id_a = r1.json()["id"]
        id_b = r2.json()["id"]

        # Reorder: B first, then A
        resp = await client.put(
            f"/api/v1/menu/branch/{branch.id}/categories/reorder",
            json={"ordered_ids": [id_b, id_a]},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data[0]["id"] == id_b
        assert data[0]["display_order"] == 0
        assert data[1]["id"] == id_a
        assert data[1]["display_order"] == 1

    async def test_reorder_rejects_incomplete_ids(self, client, owner, branch, category):
        resp = await client.put(
            f"/api/v1/menu/branch/{branch.id}/categories/reorder",
            json={"ordered_ids": [str(uuid.uuid4())]},
        )
        assert resp.status_code == 400


class TestMenuItemCRUD:
    """Menu item management endpoints."""

    async def test_create_item_success(self, client, owner, branch, category):
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={
                "category_id": str(category.id),
                "name": {"en": "Pad Thai"},
                "price": 150.00,
                "tags": ["spicy"],
            },
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"]["en"] == "Pad Thai"
        assert float(data["price"]) == 150.00
        assert data["is_available"] is True

    async def test_create_item_rejects_negative_price(self, client, owner, branch, category):
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={"name": {"en": "Bad Item"}, "price": -10.00},
        )
        assert resp.status_code == 422

    async def test_create_item_rejects_invalid_tax(self, client, owner, branch, category):
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={"name": {"en": "Bad Tax"}, "price": 100, "tax_percent": 150},
        )
        assert resp.status_code == 422

    async def test_create_item_requires_english_name(self, client, owner, branch, category):
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={"name": {"th": "ผัดไทย"}, "price": 100},
        )
        assert resp.status_code == 422

    async def test_toggle_availability(self, client, owner, branch, category, menu_item):
        # Initially available
        assert menu_item.is_available is True

        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items/{menu_item.id}/toggle"
        )
        assert resp.status_code == 200
        assert resp.json()["is_available"] is False

        # Toggle again
        resp = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items/{menu_item.id}/toggle"
        )
        assert resp.status_code == 200
        assert resp.json()["is_available"] is True

    async def test_update_item_partial(self, client, owner, branch, category, menu_item):
        resp = await client.patch(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items/{menu_item.id}",
            json={"price": 200.00},
        )
        assert resp.status_code == 200
        assert float(resp.json()["price"]) == 200.00
        # Name unchanged
        assert resp.json()["name"]["en"] == "Spring Rolls"

    async def test_delete_item(self, client, owner, branch, category, menu_item):
        resp = await client.delete(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items/{menu_item.id}"
        )
        assert resp.status_code == 204

    async def test_reorder_items(self, client, owner, branch, category):
        # Create two items
        r1 = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={"category_id": str(category.id), "name": {"en": "Item A"}, "price": 100},
        )
        r2 = await client.post(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items",
            json={"category_id": str(category.id), "name": {"en": "Item B"}, "price": 200},
        )
        id_a = r1.json()["id"]
        id_b = r2.json()["id"]

        resp = await client.put(
            f"/api/v1/menu/branch/{branch.id}/categories/{category.id}/items/reorder",
            json={"ordered_ids": [id_b, id_a]},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data[0]["id"] == id_b
        assert data[0]["display_order"] == 0
