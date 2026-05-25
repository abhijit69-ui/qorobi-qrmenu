import api from '@/lib/axios';
import { Branch } from '@/types/api';

export interface CreateBranchPayload {
  business_id: string;
  name: string;
  theme_color: string;
  currency: string;
  timezone: string;
  address?: string;
}

export async function createBranch(
  payload: CreateBranchPayload,
): Promise<Branch> {
  const res = await api.post<Branch>('/branches', payload);
  return res.data;
}

export async function getBranches(businessId: string): Promise<Branch[]> {
  const res = await api.get<Branch[]>('/branches', {
    params: { business_id: businessId },
  });
  return res.data;
}

export async function getBranch(
  branchId: string,
  businessId: string,
): Promise<Branch> {
  const res = await api.get<Branch>(`/branches/${branchId}`, {
    params: { business_id: businessId },
  });
  return res.data;
}

export async function downloadQrPng(
  branchId: string,
  businessId: string,
): Promise<Blob> {
  const res = await api.get(`/branches/${branchId}/qr/png`, {
    params: { business_id: businessId },
    responseType: 'blob',
  });
  return res.data;
}

export async function downloadQrSvg(
  branchId: string,
  businessId: string,
): Promise<Blob> {
  const res = await api.get(`/branches/${branchId}/qr/svg`, {
    params: { business_id: businessId },
    responseType: 'blob',
  });
  return res.data;
}
