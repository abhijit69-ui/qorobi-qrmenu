import { useQuery } from '@tanstack/react-query';
import { getBranchAnalytics } from '@/lib/api/analytics';

interface UseBranchAnalyticsOptions {
  enabled?: boolean;
  refetchOnWindowFocus?: boolean;
  days?: number;
}

export function useBranchAnalytics(
  branchId: string | null,
  options: UseBranchAnalyticsOptions = {},
) {
  const { enabled = true, refetchOnWindowFocus = true, days = 7 } = options;

  return useQuery({
    queryKey: ['analytics', branchId, days],
    queryFn: () => getBranchAnalytics(branchId!, days),
    enabled: !!branchId && enabled,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus,
  });
}
