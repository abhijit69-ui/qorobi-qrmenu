import api from '@/lib/axios';
import { Category, MenuItem, CategoryWithItems } from '@/types/api';

export async function downloadMenuCsv(branchId: string): Promise<void> {
  const res = await api.get(`/menu/branch/${branchId}/export.csv`, { responseType: 'blob' });
  const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `menu-${branchId}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Categories ───────────────────────────────────────────────────

export async function getCategories(branchId: string): Promise<Category[]> {
  const res = await api.get<Category[]>(`/menu/branch/${branchId}/categories`);
  return res.data;
}

export async function createCategory(
  branchId: string,
  name: Record<string, string>,
): Promise<Category> {
  const res = await api.post<Category>(`/menu/branch/${branchId}/categories`, {
    branch_id: branchId,
    name,
  });
  return res.data;
}

export async function updateCategory(
  branchId: string,
  categoryId: string,
  data: { name?: Record<string, string>; is_active?: boolean },
): Promise<Category> {
  const res = await api.patch<Category>(
    `/menu/branch/${branchId}/categories/${categoryId}`,
    data,
  );
  return res.data;
}

export async function deleteCategory(
  branchId: string,
  categoryId: string,
): Promise<void> {
  await api.delete(`/menu/branch/${branchId}/categories/${categoryId}`);
}

export async function reorderCategories(
  branchId: string,
  orderedIds: string[],
): Promise<Category[]> {
  const res = await api.put<Category[]>(
    `/menu/branch/${branchId}/categories/reorder`,
    { ordered_ids: orderedIds },
  );
  return res.data;
}

// ─── Menu Items ───────────────────────────────────────────────────

export async function getItems(
  branchId: string,
  categoryId: string,
): Promise<MenuItem[]> {
  const res = await api.get<MenuItem[]>(
    `/menu/branch/${branchId}/categories/${categoryId}/items`,
  );
  return res.data;
}

export async function createItem(
  branchId: string,
  categoryId: string,
  data: {
    name: Record<string, string>;
    description?: Record<string, string>;
    price: number;
    image_url?: string | null;
    is_available?: boolean;
    prep_time_min?: number | null;
    tags?: string[] | null;
    tax_percent?: number;
  },
): Promise<MenuItem> {
  const res = await api.post<MenuItem>(
    `/menu/branch/${branchId}/categories/${categoryId}/items`,
    { category_id: categoryId, ...data },
  );
  return res.data;
}

export async function updateItem(
  branchId: string,
  categoryId: string,
  itemId: string,
  data: Partial<{
    name: Record<string, string>;
    description: Record<string, string> | null;
    price: number;
    image_url: string | null;
    is_available: boolean;
    prep_time_min: number | null;
    tags: string[] | null;
    tax_percent: number;
  }>,
): Promise<MenuItem> {
  const res = await api.patch<MenuItem>(
    `/menu/branch/${branchId}/categories/${categoryId}/items/${itemId}`,
    data,
  );
  return res.data;
}

export async function deleteItem(
  branchId: string,
  categoryId: string,
  itemId: string,
): Promise<void> {
  await api.delete(
    `/menu/branch/${branchId}/categories/${categoryId}/items/${itemId}`,
  );
}

export async function toggleItemAvailability(
  branchId: string,
  categoryId: string,
  itemId: string,
): Promise<MenuItem> {
  const res = await api.post<MenuItem>(
    `/menu/branch/${branchId}/categories/${categoryId}/items/${itemId}/toggle`,
  );
  return res.data;
}

export async function reorderItems(
  branchId: string,
  categoryId: string,
  orderedIds: string[],
): Promise<MenuItem[]> {
  const res = await api.put<MenuItem[]>(
    `/menu/branch/${branchId}/categories/${categoryId}/items/reorder`,
    { ordered_ids: orderedIds },
  );
  return res.data;
}

export async function uploadMenuImage(
  branchId: string,
  file: File,
): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post<{ url: string }>(
    `/menu/branch/${branchId}/upload-image`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data.url;
}

export async function getFullMenu(
  branchId: string,
): Promise<CategoryWithItems[]> {
  const res = await api.get<CategoryWithItems[]>(`/menu/branch/${branchId}`);
  return res.data;
}
