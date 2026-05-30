import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types/order';

interface CartStore {
  // Keyed by branch slug so carts don't bleed across restaurants
  items: CartItem[];
  branchSlug: string | null;

  setSlug: (slug: string) => void;
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (menu_item_id: string) => void;
  updateQuantity: (menu_item_id: string, quantity: number) => void;
  clearCart: () => void;

  // Derived
  totalItems: () => number;
  totalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      branchSlug: null,

      setSlug: (slug) => {
        // Clear cart when switching to a different branch
        if (get().branchSlug !== slug) {
          set({ items: [], branchSlug: slug });
        }
      },

      addItem: (item) => {
        set((state) => {
          const existing = state.items.find((i) => i.menu_item_id === item.menu_item_id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.menu_item_id === item.menu_item_id
                  ? { ...i, quantity: i.quantity + 1 }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity: 1 }] };
        });
      },

      removeItem: (menu_item_id) => {
        set((state) => ({
          items: state.items.filter((i) => i.menu_item_id !== menu_item_id),
        }));
      },

      updateQuantity: (menu_item_id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(menu_item_id);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.menu_item_id === menu_item_id ? { ...i, quantity } : i,
          ),
        }));
      },

      clearCart: () => set({ items: [] }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: () =>
        get().items.reduce((sum, i) => sum + i.price * (1 + i.tax_percent / 100) * i.quantity, 0),
    }),
    {
      name: 'qorobi-cart',
      version: 1,
    },
  ),
);
