import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { getBusinesses, updateBusiness } from '@/lib/api/businesses';
import {
  getBranches,
  createBranch,
  updateBranch,
  updateBranchSlug,
  uploadBranchLogo,
  type CreateBranchPayload,
  type UpdateBranchPayload,
} from '@/lib/api/branches';
import { getApiErrorMessage } from '@/lib/api-error';
import { useBranchStore } from '@/stores/branch-store';
import type { Branch, Business } from '@/types/api';

// ─── Query keys ───────────────────────────────────────────────────

export const branchKeys = {
  all: (businessId: string) => ['branches', businessId] as const,
};

const businessesKey = ['businesses'] as const;

// ─── Cache helper ─────────────────────────────────────────────────
// Splice an updated Branch into the cached branches list. Keeps the array
// reference stable when no row matched (shouldn't happen after a successful
// mutation on an existing branch, but defensive).
function mergeBranchInCache(
  qc: ReturnType<typeof useQueryClient>,
  businessId: string,
  updated: Branch,
) {
  qc.setQueryData<Branch[]>(branchKeys.all(businessId), (old) => {
    if (!old) return [updated];
    let found = false;
    const next = old.map((b) => {
      if (b.id === updated.id) {
        found = true;
        return updated;
      }
      return b;
    });
    return found ? next : [...next, updated];
  });
}

// ─── List queries (also bootstrap the selection store) ───────────

/**
 * Fetches the user's businesses and auto-picks the first one if no
 * `currentBusinessId` is selected. Should be called once at the layout
 * level (the sidebar already does this) so every page can rely on the
 * selection being initialized.
 */
export function useBusinesses() {
  const currentBusinessId = useBranchStore((s) => s.currentBusinessId);
  const setCurrentBusinessId = useBranchStore((s) => s.setCurrentBusinessId);

  const query = useQuery({
    queryKey: businessesKey,
    queryFn: getBusinesses,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Auto-pick the first business when nothing is selected.
  useEffect(() => {
    if (!currentBusinessId && query.data && query.data.length > 0) {
      setCurrentBusinessId(query.data[0].id);
    }
  }, [query.data, currentBusinessId, setCurrentBusinessId]);

  return query;
}

/**
 * Fetches the branches for a given business and reconciles the persisted
 * `currentBranchId` against the list:
 *   • if no branch is selected, picks the first one;
 *   • if the selected branch is gone (deleted, or belongs to a different
 *     business after a switch), picks the first available branch;
 *   • otherwise leaves the selection untouched.
 */
export function useBranches(businessId: string | null) {
  const currentBranchId = useBranchStore((s) => s.currentBranchId);
  const setCurrentBranchId = useBranchStore((s) => s.setCurrentBranchId);

  const query = useQuery({
    queryKey: branchKeys.all(businessId ?? ''),
    queryFn: () => getBranches(businessId!),
    enabled: !!businessId,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (!query.data || query.data.length === 0) return;
    const stillExists =
      currentBranchId && query.data.some((b) => b.id === currentBranchId);
    if (!stillExists) {
      setCurrentBranchId(query.data[0].id);
    }
  }, [query.data, currentBranchId, setCurrentBranchId]);

  return query;
}

// ─── Live derivation hooks ────────────────────────────────────────
//
// `useCurrentBusiness` / `useCurrentBranch` return the live object from
// the React Query cache, keyed off the persisted id. They subscribe via
// `useQuery` + `select`, so when a mutation pushes an updated row into
// the cache, every consumer re-renders with fresh data — no manual
// store sync needed.

export function useCurrentBusiness(): Business | null {
  const currentBusinessId = useBranchStore((s) => s.currentBusinessId);

  const { data } = useQuery({
    queryKey: businessesKey,
    queryFn: getBusinesses,
    staleTime: 5 * 60 * 1000,
    // `select` runs on the cached list and is structurally compared by
    // React Query, so the same Business object yields the same reference
    // across renders — `useMemo` chains downstream stay stable.
    select: (list: Business[]) =>
      list.find((b) => b.id === currentBusinessId) ?? null,
  });

  return data ?? null;
}

export function useCurrentBranch(): Branch | null {
  const currentBusinessId = useBranchStore((s) => s.currentBusinessId);
  const currentBranchId = useBranchStore((s) => s.currentBranchId);

  const { data } = useQuery({
    queryKey: branchKeys.all(currentBusinessId ?? ''),
    queryFn: () => getBranches(currentBusinessId!),
    enabled: !!currentBusinessId,
    staleTime: 5 * 60 * 1000,
    select: (list: Branch[]) =>
      list.find((b) => b.id === currentBranchId) ?? null,
  });

  return data ?? null;
}

// ─── Mutations ────────────────────────────────────────────────────
//
// All branch mutations push the canonical updated Branch returned by the
// backend straight into the React Query cache via `setQueryData`. Because
// `useCurrentBranch` / cards / panels all subscribe to that cache, the
// fresh values flow through automatically — there's no longer any need
// to manually sync the Zustand store after a mutation.

export function useUpdateBusiness() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, name }: { businessId: string; name: string }) =>
      updateBusiness(businessId, { name }),
    onSuccess: (updated: Business) => {
      qc.setQueryData<Business[]>(businessesKey, (old) =>
        old ? old.map((b) => (b.id === updated.id ? updated : b)) : [updated],
      );
      toast.success('Business name updated');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Failed to update business')),
  });
}

export function useUpdateBranch(businessId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      branchId,
      payload,
    }: {
      branchId: string;
      payload: UpdateBranchPayload;
    }) => updateBranch(branchId, businessId, payload),
    onSuccess: (updated: Branch) => {
      mergeBranchInCache(qc, businessId, updated);
      toast.success('Branch updated');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Failed to update branch')),
  });
}

export function useUpdateBranchSlug(businessId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      branchId,
      newSlug,
    }: {
      branchId: string;
      newSlug: string;
    }) => updateBranchSlug(branchId, businessId, newSlug),
    onSuccess: (updated: Branch) => {
      mergeBranchInCache(qc, businessId, updated);
      toast.success('Slug updated');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Failed to update slug')),
  });
}

export function useUploadBranchLogo(businessId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, file }: { branchId: string; file: File }) =>
      uploadBranchLogo(branchId, businessId, file),
    onSuccess: (updated: Branch) => {
      mergeBranchInCache(qc, businessId, updated);
      toast.success('Logo uploaded');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Logo upload failed')),
  });
}

export function useCreateBranch(businessId: string) {
  const qc = useQueryClient();
  const setCurrentBranchId = useBranchStore((s) => s.setCurrentBranchId);

  return useMutation({
    mutationFn: (payload: Omit<CreateBranchPayload, 'business_id'>) =>
      createBranch({ ...payload, business_id: businessId }),
    onSuccess: (created: Branch) => {
      qc.setQueryData<Branch[]>(branchKeys.all(businessId), (old) =>
        old ? [...old, created] : [created],
      );
      setCurrentBranchId(created.id);
      toast.success(`"${created.name}" is now active`, {
        description: 'Switch branches anytime from the top of the sidebar.',
      });
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Failed to create branch')),
  });
}
