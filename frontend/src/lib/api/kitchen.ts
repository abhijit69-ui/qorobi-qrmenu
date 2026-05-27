import type { DashboardOrder } from '@/lib/api/orders-dashboard';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;
const SKIP_NGROK = { 'ngrok-skip-browser-warning': 'true' };

export async function verifyKitchenPin(slug: string, pin: string): Promise<string> {
  const res = await fetch(`${API_URL}/kitchen/${slug}/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...SKIP_NGROK },
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? 'Invalid PIN');
  }
  const data = await res.json();
  return data.access_token;
}

export async function getKitchenOrders(slug: string, token: string): Promise<DashboardOrder[]> {
  const res = await fetch(`${API_URL}/kitchen/${slug}/orders`, {
    headers: { Authorization: `Bearer ${token}`, ...SKIP_NGROK },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Failed to fetch kitchen orders');
  return res.json();
}

export async function updateKitchenOrderStatus(
  slug: string,
  orderId: string,
  status: string,
  token: string,
): Promise<void> {
  await fetch(`${API_URL}/kitchen/${slug}/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...SKIP_NGROK },
    body: JSON.stringify({ status }),
  });
}
