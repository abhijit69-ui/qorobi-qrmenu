import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getBusinesses } from '@/lib/api/businesses';
import { getBranches } from '@/lib/api/branches';
import { useBranchStore } from '@/stores/branch-store';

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
    queryKey: ['branches', businessId],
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
