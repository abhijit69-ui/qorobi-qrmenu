import api from '@/lib/axios';
import { Business } from '@/types/api';

export async function createBusiness(name: string): Promise<Business> {
  const res = await api.post<Business>('/businesses', { name });
  return res.data;
}

export async function getBusinesses(): Promise<Business[]> {
  const res = await api.get<Business[]>('/businesses');
  return res.data;
}

export async function updateBusiness(
  businessId: string,
  payload: { name?: string },
): Promise<Business> {
  const res = await api.patch<Business>(`/businesses/${businessId}`, payload);
  return res.data;
}
