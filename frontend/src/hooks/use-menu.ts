import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
  getItems,
  createItem,
  updateItem,
  deleteItem,
  toggleItemAvailability,
  uploadMenuImage,
  getFullMenu,
  reorderItems,
} from '@/lib/api/menu';
import type { Category, MenuItem } from '@/types/api';

// ─── Query Keys ───────────────────────────────────────────────────

export const menuKeys = {
  categories: (branchId: string) => ['categories', branchId] as const,
  items: (branchId: string, categoryId: string) =>
    ['items', branchId, categoryId] as const,
  fullMenu: (branchId: string) => ['full-menu', branchId] as const,
};

// ─── Revalidation helper ──────────────────────────────────────────
// Fire-and-forget: tells Next.js to purge the ISR cache for the public
// menu page so the next visitor sees the updated menu immediately.

function revalidatePublicMenu(slug: string | null | undefined) {
  if (!slug) return;
  fetch('/api/revalidate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug, secret: process.env.NEXT_PUBLIC_REVALIDATE_SECRET }),
  }).catch(() => {}); // best-effort, never block the UI
}

// ─── Categories ───────────────────────────────────────────────────

export function useCategories(branchId: string | null) {
  return useQuery({
    queryKey: menuKeys.categories(branchId ?? ''),
    queryFn: () => getCategories(branchId!),
    enabled: !!branchId,
    staleTime: 30 * 1000,
  });
}

export function useCreateCategory(branchId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: Record<string, string>) =>
      createCategory(branchId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
      toast.success('Category created');
    },
    onError: () => toast.error('Failed to create category'),
  });
}

export function useUpdateCategory(branchId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      data,
    }: {
      categoryId: string;
      data: { name?: Record<string, string>; is_active?: boolean };
    }) => updateCategory(branchId, categoryId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
      toast.success('Category updated');
    },
    onError: () => toast.error('Failed to update category'),
  });
}

export function useDeleteCategory(branchId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(branchId, categoryId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
      toast.success('Category deleted');
    },
    onError: () => toast.error('Failed to delete category'),
  });
}

export function useReorderCategories(branchId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderCategories(branchId, orderedIds),
    onMutate: async (orderedIds) => {
      await qc.cancelQueries({ queryKey: menuKeys.categories(branchId) });
      const previous = qc.getQueryData<Category[]>(
        menuKeys.categories(branchId),
      );
      if (previous) {
        const reordered = orderedIds
          .map((id) => previous.find((c) => c.id === id)!)
          .filter(Boolean);
        qc.setQueryData(menuKeys.categories(branchId), reordered);
      }
      return { previous };
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(menuKeys.categories(branchId), ctx.previous);
      }
      toast.error('Failed to reorder categories');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
    },
  });
}

// ─── Menu Items ───────────────────────────────────────────────────

export function useItems(branchId: string | null, categoryId: string | null) {
  return useQuery({
    queryKey: menuKeys.items(branchId ?? '', categoryId ?? ''),
    queryFn: () => getItems(branchId!, categoryId!),
    enabled: !!branchId && !!categoryId,
    staleTime: 30 * 1000,
  });
}

export function useCreateItem(branchId: string, categoryId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof createItem>[2]) =>
      createItem(branchId, categoryId, data),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
      toast.success('Item created');
    },
    onError: () => toast.error('Failed to create item'),
  });
}

export function useUpdateItem(branchId: string, categoryId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      data,
    }: {
      itemId: string;
      data: Parameters<typeof updateItem>[3];
    }) => updateItem(branchId, categoryId, itemId, data),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
      toast.success('Item updated');
    },
    onError: () => toast.error('Failed to update item'),
  });
}

export function useDeleteItem(branchId: string, categoryId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => deleteItem(branchId, categoryId, itemId),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
      toast.success('Item deleted');
    },
    onError: () => toast.error('Failed to delete item'),
  });
}

export function useToggleAvailability(branchId: string, categoryId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      toggleItemAvailability(branchId, categoryId, itemId),
    onMutate: async (itemId) => {
      await qc.cancelQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      const previous = qc.getQueryData<MenuItem[]>(
        menuKeys.items(branchId, categoryId),
      );
      if (previous) {
        qc.setQueryData(
          menuKeys.items(branchId, categoryId),
          previous.map((item) =>
            item.id === itemId
              ? { ...item, is_available: !item.is_available }
              : item,
          ),
        );
      }
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(menuKeys.items(branchId, categoryId), ctx.previous);
      }
      toast.error('Failed to update availability');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
    },
  });
}

export function useReorderItems(branchId: string, categoryId: string, slug?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderItems(branchId, categoryId, orderedIds),
    onMutate: async (orderedIds) => {
      await qc.cancelQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      const previous = qc.getQueryData<MenuItem[]>(
        menuKeys.items(branchId, categoryId),
      );
      if (previous) {
        const reordered = orderedIds
          .map((id) => previous.find((i) => i.id === id)!)
          .filter(Boolean);
        qc.setQueryData(menuKeys.items(branchId, categoryId), reordered);
      }
      return { previous };
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(menuKeys.items(branchId, categoryId), ctx.previous);
      }
      toast.error('Failed to reorder items');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      revalidatePublicMenu(slug);
    },
  });
}

export function useUploadMenuImage(branchId: string) {
  return useMutation({
    mutationFn: (file: File) => uploadMenuImage(branchId, file),
    onError: () => toast.error('Image upload failed'),
  });
}

export function useFullMenu(branchId: string | null) {
  return useQuery({
    queryKey: menuKeys.fullMenu(branchId ?? ''),
    queryFn: () => getFullMenu(branchId!),
    enabled: !!branchId,
    staleTime: 30 * 1000,
  });
}

// ─── Query Keys ───────────────────────────────────────────────────

export const menuKeys = {
  categories: (branchId: string) => ['categories', branchId] as const,
  items: (branchId: string, categoryId: string) =>
    ['items', branchId, categoryId] as const,
  fullMenu: (branchId: string) => ['full-menu', branchId] as const,
};

// ─── Categories ───────────────────────────────────────────────────

export function useCategories(branchId: string | null) {
  return useQuery({
    queryKey: menuKeys.categories(branchId ?? ''),
    queryFn: () => getCategories(branchId!),
    enabled: !!branchId,
    staleTime: 30 * 1000,
  });
}

export function useCreateCategory(branchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: Record<string, string>) =>
      createCategory(branchId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      toast.success('Category created');
    },
    onError: () => toast.error('Failed to create category'),
  });
}

export function useUpdateCategory(branchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      data,
    }: {
      categoryId: string;
      data: { name?: Record<string, string>; is_active?: boolean };
    }) => updateCategory(branchId, categoryId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      toast.success('Category updated');
    },
    onError: () => toast.error('Failed to update category'),
  });
}

export function useDeleteCategory(branchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(branchId, categoryId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      toast.success('Category deleted');
    },
    onError: () => toast.error('Failed to delete category'),
  });
}

export function useReorderCategories(branchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderCategories(branchId, orderedIds),
    onMutate: async (orderedIds) => {
      // Optimistic update
      await qc.cancelQueries({ queryKey: menuKeys.categories(branchId) });
      const previous = qc.getQueryData<Category[]>(
        menuKeys.categories(branchId),
      );
      if (previous) {
        const reordered = orderedIds
          .map((id) => previous.find((c) => c.id === id)!)
          .filter(Boolean);
        qc.setQueryData(menuKeys.categories(branchId), reordered);
      }
      return { previous };
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(menuKeys.categories(branchId), ctx.previous);
      }
      toast.error('Failed to reorder categories');
    },
    onSettled: () => {
      // Reconcile full-menu cache with server truth (order may surface there)
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
    },
  });
}

// ─── Menu Items ───────────────────────────────────────────────────

export function useItems(branchId: string | null, categoryId: string | null) {
  return useQuery({
    queryKey: menuKeys.items(branchId ?? '', categoryId ?? ''),
    queryFn: () => getItems(branchId!, categoryId!),
    enabled: !!branchId && !!categoryId,
    staleTime: 30 * 1000,
  });
}

export function useCreateItem(branchId: string, categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof createItem>[2]) =>
      createItem(branchId, categoryId, data),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      toast.success('Item created');
    },
    onError: () => toast.error('Failed to create item'),
  });
}

export function useUpdateItem(branchId: string, categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      data,
    }: {
      itemId: string;
      data: Parameters<typeof updateItem>[3];
    }) => updateItem(branchId, categoryId, itemId, data),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      toast.success('Item updated');
    },
    onError: () => toast.error('Failed to update item'),
  });
}

export function useDeleteItem(branchId: string, categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => deleteItem(branchId, categoryId, itemId),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      qc.invalidateQueries({ queryKey: menuKeys.categories(branchId) });
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
      toast.success('Item deleted');
    },
    onError: () => toast.error('Failed to delete item'),
  });
}

export function useToggleAvailability(branchId: string, categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      toggleItemAvailability(branchId, categoryId, itemId),
    onMutate: async (itemId) => {
      // Optimistic update — flip is_available immediately
      await qc.cancelQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      const previous = qc.getQueryData<MenuItem[]>(
        menuKeys.items(branchId, categoryId),
      );
      if (previous) {
        qc.setQueryData(
          menuKeys.items(branchId, categoryId),
          previous.map((item) =>
            item.id === itemId
              ? { ...item, is_available: !item.is_available }
              : item,
          ),
        );
      }
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(menuKeys.items(branchId, categoryId), ctx.previous);
      }
      toast.error('Failed to update availability');
    },
    onSettled: () => {
      // Reconcile full-menu cache with server truth after success or rollback
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
    },
  });
}

export function useReorderItems(branchId: string, categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderItems(branchId, categoryId, orderedIds),
    onMutate: async (orderedIds) => {
      // Optimistic update — reorder immediately in the UI
      await qc.cancelQueries({
        queryKey: menuKeys.items(branchId, categoryId),
      });
      const previous = qc.getQueryData<MenuItem[]>(
        menuKeys.items(branchId, categoryId),
      );
      if (previous) {
        const reordered = orderedIds
          .map((id) => previous.find((i) => i.id === id)!)
          .filter(Boolean);
        qc.setQueryData(menuKeys.items(branchId, categoryId), reordered);
      }
      return { previous };
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(menuKeys.items(branchId, categoryId), ctx.previous);
      }
      toast.error('Failed to reorder items');
    },
    onSettled: () => {
      // Reconcile full-menu cache (item order surfaces there too)
      qc.invalidateQueries({ queryKey: menuKeys.fullMenu(branchId) });
    },
  });
}

export function useUploadMenuImage(branchId: string) {
  return useMutation({
    mutationFn: (file: File) => uploadMenuImage(branchId, file),
    onError: () => toast.error('Image upload failed'),
  });
}

export function useFullMenu(branchId: string | null) {
  return useQuery({
    queryKey: menuKeys.fullMenu(branchId ?? ''),
    queryFn: () => getFullMenu(branchId!),
    enabled: !!branchId,
    staleTime: 30 * 1000,
  });
}
