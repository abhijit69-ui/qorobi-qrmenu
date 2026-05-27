import type { Order } from '@/types/order';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

export interface PlaceOrderPayload {
  branch_id: string;
  table_number: string | null;
  special_instructions: string | null;
  idempotency_key: string;
  items: {
    menu_item_id: string;
    quantity: number;
    special_instructions: string | null;
  }[];
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<Order> {
  const res = await fetch(`${API_URL}/public/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? 'Failed to place order');
  }
  return res.json();
}

export async function getOrderStatus(orderId: string): Promise<Order> {
  const res = await fetch(`${API_URL}/public/orders/${orderId}/status`, {
    headers: { 'ngrok-skip-browser-warning': 'true' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Order not found');
  return res.json();
}

export async function cancelOrder(orderId: string): Promise<void> {
  const res = await fetch(`${API_URL}/public/orders/${orderId}/cancel`, {
    method: 'POST',
    headers: { 'ngrok-skip-browser-warning': 'true' },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? 'Failed to cancel order');
  }
}


export async function lookupOrderByCode(shortCode: string): Promise<Order> {
  const res = await fetch(`${API_URL}/public/orders/code/${shortCode}`, {
    headers: { 'ngrok-skip-browser-warning': 'true' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Order not found');
  return res.json();
}
