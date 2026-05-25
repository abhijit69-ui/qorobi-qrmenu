import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { getBusinesses } from '@/lib/api/businesses';
import {
  getBranches,
  updateBranch,
  updateBranchSlug,
  uploadBranchLogo,
  type UpdateBranchPayload,
} from '@/lib/api/branches';
import { getApiErrorMessage } from '@/lib/api-error';
import { useBranchStore } from '@/stores/branch-store';
import type { Branch } from '@/types/api';

// ─── Query keys ───────────────────────────────────────────────────

export const branchKeys = {
  all: (businessId: string) => ['branches', businessId] as const,
};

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

export function useBusinesses() {
  const { currentBusiness, setCurrentBusiness } = useBranchStore();

  const query = useQuery({
    queryKey: ['businesses'],
    queryFn: getBusinesses,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Auto-set first business if store is empty
  useEffect(() => {
    if (!currentBusiness && query.data && query.data.length > 0) {
      setCurrentBusiness(query.data[0]);
    }
  }, [query.data, currentBusiness, setCurrentBusiness]);

  return query;
}

export function useBranches(businessId: string | null) {
  const { currentBranch, setCurrentBranch } = useBranchStore();

  const query = useQuery({
    queryKey: branchKeys.all(businessId ?? ''),
    queryFn: () => getBranches(businessId!),
    enabled: !!businessId,
    staleTime: 5 * 60 * 1000,
  });

  // Auto-set first branch if store is empty
  useEffect(() => {
    if (!currentBranch && query.data && query.data.length > 0) {
      setCurrentBranch(query.data[0]);
    }
  }, [query.data, currentBranch, setCurrentBranch]);

  return query;
}

// ─── Mutations ────────────────────────────────────────────────────
//
// All branch mutations push the canonical updated Branch returned by the
// backend straight into the React Query cache via `setQueryData`. This:
//   • avoids an extra GET roundtrip after every save
//   • gives consumers (cards, panel, overview tab) instant fresh data
//   • keeps the branches array reference stable for downstream `useMemo`s
//
// The branch store is also synced so any code reading `currentBranch`
// (e.g., the menu builder) sees the new values immediately.

export function useUpdateBranch(businessId: string) {
  const qc = useQueryClient();
  const { currentBranch, setCurrentBranch } = useBranchStore();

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
      if (currentBranch?.id === updated.id) setCurrentBranch(updated);
      toast.success('Branch updated');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Failed to update branch')),
  });
}

export function useUpdateBranchSlug(businessId: string) {
  const qc = useQueryClient();
  const { currentBranch, setCurrentBranch } = useBranchStore();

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
      if (currentBranch?.id === updated.id) setCurrentBranch(updated);
      toast.success('Slug updated');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Failed to update slug')),
  });
}

export function useUploadBranchLogo(businessId: string) {
  const qc = useQueryClient();
  const { currentBranch, setCurrentBranch } = useBranchStore();

  return useMutation({
    mutationFn: ({ branchId, file }: { branchId: string; file: File }) =>
      uploadBranchLogo(branchId, businessId, file),
    onSuccess: (updated: Branch) => {
      mergeBranchInCache(qc, businessId, updated);
      if (currentBranch?.id === updated.id) setCurrentBranch(updated);
      toast.success('Logo uploaded');
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, 'Logo upload failed')),
  });
}
