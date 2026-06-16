'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, ChefHat, Bell, Utensils, XCircle, Printer } from 'lucide-react';
import { toast } from 'sonner';
import type { Order, OrderStatus } from '@/types/order';
import { ORDER_STATUS_LABELS, ORDER_STATUS_DESCRIPTIONS } from '@/types/order';
import { INAPP_LABELS } from '@/lib/constants';
import { removeActiveOrder } from '@/lib/active-orders';
import { cancelOrder } from '@/lib/api/orders';
import { formatCurrency } from '@/lib/utils';
import { printReceipt } from '@/lib/print-receipt';
import { createSSE, type SSEClient } from '@/lib/sse';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

const STATUS_ORDER: OrderStatus[] = [
  'pending_verification',
  'accepted',
  'preparing',
  'ready',
  'served',
];

const STATUS_ICONS: Record<OrderStatus, React.ReactNode> = {
  pending_verification: <Clock className='w-5 h-5' />,
  accepted: <CheckCircle2 className='w-5 h-5' />,
  preparing: <ChefHat className='w-5 h-5' />,
  ready: <Bell className='w-5 h-5' />,
  served: <Utensils className='w-5 h-5' />,
  canceled: <XCircle className='w-5 h-5' />,
};

interface OrderTrackerProps {
  order: Order;
  branchSlug: string;
  currency: string;
  lang?: string;
  branchName?: string;
}

export function OrderTracker({ order: initialOrder, branchSlug, currency, lang = 'en', branchName }: OrderTrackerProps) {
  const L = INAPP_LABELS[lang] ?? INAPP_LABELS['en'];
  const router = useRouter();
  const [order, setOrder] = useState<Order>(initialOrder);
  const eventSourceRef = useRef<SSEClient | null>(null);

  useEffect(() => {
    // Connect SSE for live status updates.
    // Uses a fetch-based client so the `ngrok-skip-browser-warning` header
    // can be sent (native EventSource cannot set headers and gets blocked
    // by the ngrok interstitial when tunneling the backend).
    const url = `${API_URL}/sse/order/${order.id}/status`;
    const es = createSSE(url);
    eventSourceRef.current = es;

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event === 'status_update' && data.status) {
          setOrder((prev) => ({ ...prev, status: data.status as OrderStatus }));
          if (data.status === 'served' || data.status === 'canceled') {
            removeActiveOrder(order.id);
          }
        }
      } catch {
        // ignore malformed messages
      }
    };

    es.onerror = () => {
      // SSE auto-reconnects on error — no action needed
    };

    return () => {
      es.close();
    };
  }, [order.id]);

  const isCanceled = order.status === 'canceled';
  const currentIndex = STATUS_ORDER.indexOf(order.status);
  const items = order.items_snapshot?.items ?? [];

  // Compute totals from snapshot so we always show the correct tax-inclusive
  // total to the customer, even for legacy orders saved before the backend
  // started storing tax-inclusive totals.
  const subtotal = items.reduce(
    (sum, i) => sum + parseFloat(i.price) * i.quantity,
    0,
  );
  const totalTax = items.reduce(
    (sum, i) =>
      sum + parseFloat(i.price) * (parseFloat(i.tax_percent) / 100) * i.quantity,
    0,
  );
  const total = subtotal + totalTax;

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Header */}
      <div className={`px-4 pt-10 pb-8 text-center ${isCanceled ? 'bg-red-50' : 'bg-white'}`}>
        <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
          isCanceled ? 'bg-red-100 text-red-500' : order.status === 'served' ? 'bg-green-100 text-green-600' : 'bg-blue-50 text-blue-600'
        }`}>
          {STATUS_ICONS[order.status]}
        </div>
        <h1 className='text-2xl font-bold text-gray-900 mb-1'>
          {L[`status_${order.status}`] ?? ORDER_STATUS_LABELS[order.status]}
        </h1>
        <p className='text-gray-500 text-sm max-w-xs mx-auto'>
          {L[`desc_${order.status}`] ?? ORDER_STATUS_DESCRIPTIONS[order.status]}
        </p>
        <div className='mt-4 inline-flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2'>
          <span className='text-xs text-gray-500'>Order</span>
          <span className='font-bold text-gray-900 text-lg tracking-widest'>#{order.short_code}</span>
        </div>
        {order.table_number && (
          <p className='text-sm text-gray-500 mt-2'>Table: {order.table_number}</p>
        )}
      </div>

      <div className='max-w-sm mx-auto px-4 py-6 space-y-6'>
        {/* Progress timeline */}
        {!isCanceled && (
          <div className='bg-white rounded-2xl p-5 shadow-sm'>
            <h2 className='font-semibold text-sm text-gray-700 mb-4'>{L.order_progress}</h2>
            <div className='space-y-4'>
              {STATUS_ORDER.map((s, idx) => {
                const done = idx <= currentIndex;
                const active = idx === currentIndex;
                return (
                  <div key={s} className='flex items-start gap-3'>
                    <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      done ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {done ? <CheckCircle2 className='w-4 h-4' /> : <div className='w-2 h-2 rounded-full bg-current' />}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${active ? 'text-gray-900' : done ? 'text-gray-600' : 'text-gray-400'}`}>
                        {L[`status_${s}`] ?? ORDER_STATUS_LABELS[s]}
                      </p>
                      {active && (
                        <p className='text-xs text-gray-500 mt-0.5'>{L[`desc_${s}`] ?? ORDER_STATUS_DESCRIPTIONS[s]}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Order summary */}
        <div className='bg-white rounded-2xl p-5 shadow-sm'>
          <h2 className='font-semibold text-sm text-gray-700 mb-3'>{L.order_summary}</h2>
          <div className='space-y-2'>
            {items.map((item, idx) => {
              const base = parseFloat(item.price) * item.quantity;
              const tax = base * (parseFloat(item.tax_percent) / 100);
              return (
                <div key={idx} className='flex justify-between text-sm'>
                  <span className='text-gray-600'>{item.quantity}× {item.name}</span>
                  <div className='text-right'>
                    <span className='font-medium text-gray-900'>{formatCurrency(base + tax, currency)}</span>
                    {tax > 0 && (
                      <p className='text-xs text-gray-400'>incl. {formatCurrency(tax, currency)} tax</p>
                    )}
                  </div>
                </div>
              );
            })}
            <div className='border-t pt-2 space-y-1'>
              <div className='flex justify-between text-xs text-gray-500'>
                <span>{L.subtotal}</span>
                <span>{formatCurrency(subtotal, currency)}</span>
              </div>
              {totalTax > 0 && (
                <div className='flex justify-between text-xs text-gray-500'>
                  <span>{L.tax}</span>
                  <span>{formatCurrency(totalTax, currency)}</span>
                </div>
              )}
              <div className='flex justify-between font-bold text-sm pt-1 border-t'>
                <span>{L.total}</span>
                <span>{formatCurrency(total, currency)}</span>
              </div>
            </div>
          </div>
          {order.special_instructions && (
            <p className='mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2'>
              📝 {order.special_instructions}
            </p>
          )}
        </div>

        {/* Print / save receipt — available once cashier has confirmed payment */}
        {(order.status === 'accepted' || order.status === 'preparing' || order.status === 'ready' || order.status === 'served') && (
          <button
            onClick={() => printReceipt(order, currency, branchName)}
            className='w-full py-3 rounded-2xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2'
          >
            <Printer className='w-4 h-4' />
            Print / Save receipt
          </button>
        )}

        {/* Cancel order — only when pending */}
        {order.status === 'pending_verification' && (
          <button
            onClick={async () => {
              try {
                await cancelOrder(order.id);
                removeActiveOrder(order.id);
                setOrder((prev) => ({ ...prev, status: 'canceled' as OrderStatus }));
                toast.success('Order canceled');
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to cancel');
              }
            }}
            className='w-full py-3 rounded-2xl border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors'
          >
            {L.cancel_order}
          </button>
        )}

        {/* Back to menu */}
        <button
          onClick={() => router.push(`/m/${branchSlug}`)}
          className='w-full py-3 rounded-2xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors'
        >
          {L.back_to_menu}
        </button>
      </div>
    </div>
  );
}
