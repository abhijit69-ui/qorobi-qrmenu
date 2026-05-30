import api from '@/lib/axios';
import type { OrderStatus } from '@/types/order';

export interface DashboardOrder {
  id: string;
  branch_id: string;
  short_code: string;
  order_number: string;
  table_number: string | null;
  status: OrderStatus;
  special_instructions: string | null;
  total_amount: string;
  items_snapshot: { items: Array<{ name: string; quantity: number; price: string; tax_percent: string; special_instructions: string | null }> };
  expires_at: string | null;
  created_at: string;
}

export async function getOrders(branchId: string, activeOnly = true): Promise<DashboardOrder[]> {
  const res = await api.get<DashboardOrder[]>(`/branches/${branchId}/orders`, {
    params: { active_only: activeOnly },
  });
  return res.data;
}

export async function getOrderByCode(branchId: string, shortCode: string): Promise<DashboardOrder> {
  const res = await api.get<DashboardOrder>(`/branches/${branchId}/orders/code/${shortCode}`);
  return res.data;
}

export async function updateOrderStatus(
  branchId: string,
  orderId: string,
  status: OrderStatus,
): Promise<DashboardOrder> {
  const res = await api.patch<DashboardOrder>(`/branches/${branchId}/orders/${orderId}/status`, { status });
  return res.data;
}
