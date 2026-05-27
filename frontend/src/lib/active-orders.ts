const STORAGE_KEY = 'qorobi-active-orders';

interface StoredOrder {
  id: string;
  shortCode: string;
  branchSlug: string;
  placedAt: number; // timestamp
}

export function saveActiveOrder(order: StoredOrder): void {
  const orders = getActiveOrders();
  orders.push(order);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

export function getActiveOrders(): StoredOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const orders: StoredOrder[] = JSON.parse(raw);
    // Prune orders older than 2 hours (they're definitely served/canceled by then)
    const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
    return orders.filter((o) => o.placedAt > twoHoursAgo);
  } catch {
    return [];
  }
}

export function getActiveOrdersForBranch(branchSlug: string): StoredOrder[] {
  return getActiveOrders().filter((o) => o.branchSlug === branchSlug);
}

export function removeActiveOrder(orderId: string): void {
  const orders = getActiveOrders().filter((o) => o.id !== orderId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}
