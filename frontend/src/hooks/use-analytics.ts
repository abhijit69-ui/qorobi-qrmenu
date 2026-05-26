import { useQuery } from '@tanstack/react-query';
import { getBranchAnalytics } from '@/lib/api/analytics';

interface UseBranchAnalyticsOptions {
  /**
   * Gates the network request even when `branchId` is set. Use for lazy
   * patterns like "only fetch when the card scrolls into view".
   * Defaults to `true`.
   */
  enabled?: boolean;
  /**
   * Whether to refetch when the window regains focus. Disable for grid
   * usages where N branches × focus events would amplify into N requests.
   * Defaults to `true`.
   */
  refetchOnWindowFocus?: boolean;
}

export function useBranchAnalytics(
  branchId: string | null,
  options: UseBranchAnalyticsOptions = {},
) {
  const { enabled = true, refetchOnWindowFocus = true } = options;

  return useQuery({
    queryKey: ['analytics', branchId],
    queryFn: () => getBranchAnalytics(branchId!),
    enabled: !!branchId && enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchOnWindowFocus,
  });
}
