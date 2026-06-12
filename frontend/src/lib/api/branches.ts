import api from '@/lib/axios';
import { Branch, WhatsAppConfig } from '@/types/api';

export interface CreateBranchPayload {
  business_id: string;
  name: string;
  theme_color: string;
  currency: string;
  timezone: string;
  address?: string;
}

// Mirrors backend `BranchUpdate` schema. All fields optional — only dirty
// fields are sent. Slug is updated via its own endpoint (`updateBranchSlug`).
export interface UpdateBranchPayload {
  name?: string;
  theme_color?: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  currency?: string;
  timezone?: string;
  logo_url?: string | null;
  is_active?: boolean;
  ordering_enabled?: boolean;
  whatsapp_config?: WhatsAppConfig | null;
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

export async function updateBranch(
  branchId: string,
  businessId: string,
  payload: UpdateBranchPayload,
): Promise<Branch> {
  const res = await api.patch<Branch>(`/branches/${branchId}`, payload, {
    params: { business_id: businessId },
  });
  return res.data;
}

export async function updateBranchSlug(
  branchId: string,
  businessId: string,
  newSlug: string,
): Promise<Branch> {
  const res = await api.patch<Branch>(
    `/branches/${branchId}/slug`,
    null,
    { params: { business_id: businessId, new_slug: newSlug } },
  );
  return res.data;
}

export async function uploadBranchLogo(
  branchId: string,
  businessId: string,
  file: File,
): Promise<Branch> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post<Branch>(
    `/branches/${branchId}/logo`,
    formData,
    {
      params: { business_id: businessId },
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );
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
