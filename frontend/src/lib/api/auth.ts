import api from '@/lib/axios';
import { Owner } from '@/types/api';

export async function syncOwner(): Promise<Owner> {
  const res = await api.post<Owner>('/auth/me');
  return res.data;
}

export async function deleteAccount(): Promise<void> {
  await api.delete('/auth/me');
}
