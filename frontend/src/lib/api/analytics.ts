import api from '@/lib/axios';
import { AnalyticsDashboard } from '@/types/api';

export async function getBranchAnalytics(
  branchId: string,
  days: number = 7,
): Promise<AnalyticsDashboard> {
  const res = await api.get<AnalyticsDashboard>(
    `/analytics/branch/${branchId}`,
    { params: { days } },
  );
  return res.data;
}
