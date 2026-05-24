import { useQuery } from '@tanstack/react-query';
import { getBranchAnalytics } from '@/lib/api/analytics';

export function useBranchAnalytics(branchId: string | null) {
  return useQuery({
    queryKey: ['analytics', branchId],
    queryFn: () => getBranchAnalytics(branchId!),
    enabled: !!branchId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchOnWindowFocus: true,
  });
}
