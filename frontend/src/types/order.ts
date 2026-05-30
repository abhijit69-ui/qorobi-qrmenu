export type OrderStatus =
  | 'pending_verification'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'canceled';

export interface OrderItemSnapshot {
  menu_item_id: string;
  name: string;
  price: string;
  quantity: number;
  special_instructions: string | null;
  tax_percent: string;
}

export interface Order {
  id: string;
  branch_id: string;
  short_code: string;
  order_number: string;
  table_number: string | null;
  status: OrderStatus;
  special_instructions: string | null;
  total_amount: string;
  items_snapshot: { items: OrderItemSnapshot[] };
  expires_at: string | null;
  created_at: string;
}

export interface CartItem {
  menu_item_id: string;
  name: string;
  price: number;
  tax_percent: number;
  quantity: number;
  special_instructions: string | null;
  image_url: string | null;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_verification: 'Waiting for cashier',
  accepted: 'Order confirmed',
  preparing: 'Being prepared',
  ready: 'Ready for pickup',
  served: 'Served',
  canceled: 'Canceled',
};

export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  pending_verification: 'Please go to the cashier to confirm your order and pay.',
  accepted: 'Payment confirmed. Your order is in the queue.',
  preparing: 'The kitchen is working on your order.',
  ready: 'Your order is ready! Please collect it.',
  served: 'Enjoy your meal!',
  canceled: 'This order was canceled.',
};
