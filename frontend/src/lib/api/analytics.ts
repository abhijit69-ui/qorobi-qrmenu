import api from '@/lib/axios';
import { AnalyticsDashboard } from '@/types/api';

export async function getBranchAnalytics(
  branchId: string,
): Promise<AnalyticsDashboard> {
  const res = await api.get<AnalyticsDashboard>(
    `/analytics/branch/${branchId}`,
  );
  return res.data;
}
