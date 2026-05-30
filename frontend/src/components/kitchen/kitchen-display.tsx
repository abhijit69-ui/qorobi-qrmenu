'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ChefHat, CheckCircle2, Clock, Bell, RefreshCw } from 'lucide-react';
import { verifyKitchenPin, getKitchenOrders, updateKitchenOrderStatus } from '@/lib/api/kitchen';
import type { DashboardOrder } from '@/lib/api/orders-dashboard';
import { createSSE, type SSEClient } from '@/lib/sse';
import type { OrderStatus } from '@/types/order';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;
const TOKEN_KEY = (slug: string) => `kitchen_token_${slug}`;

// Color urgency by elapsed minutes
function urgencyClass(createdAt: string): string {
  const mins = (Date.now() - new Date(createdAt).getTime()) / 60000;
  if (mins > 20) return 'border-red-500 bg-red-950/40';
  if (mins > 10) return 'border-amber-500 bg-amber-950/30';
  return 'border-gray-700 bg-gray-800/60';
}

function playBeep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 1000;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
    setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch { /* ignore */ }
}

// ─── PIN Screen ───────────────────────────────────────────────────

function PinScreen({ slug, onSuccess }: { slug: string; onSuccess: (token: string) => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length !== 4) return;
    setLoading(true);
    setError('');
    try {
      const token = await verifyKitchenPin(slug, pin);
      sessionStorage.setItem(TOKEN_KEY(slug), token);
      onSuccess(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid PIN');
      setPin('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className='min-h-screen bg-gray-950 flex items-center justify-center p-4'>
      <div className='w-full max-w-xs text-center space-y-6'>
        <div className='flex flex-col items-center gap-3'>
          <div className='w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center'>
            <ChefHat className='w-8 h-8 text-white' />
          </div>
          <h1 className='text-white text-xl font-bold'>Kitchen Display</h1>
          <p className='text-gray-400 text-sm'>Enter your 4-digit PIN to continue</p>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <input
            type='password'
            inputMode='numeric'
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder='••••'
            autoFocus
            className='w-full text-center text-3xl tracking-[0.5em] bg-gray-800 text-white border border-gray-700 rounded-2xl px-4 py-4 focus:outline-none focus:border-gray-500 placeholder:text-gray-600'
          />
          {error && <p className='text-red-400 text-sm'>{error}</p>}
          <button
            type='submit'
            disabled={pin.length !== 4 || loading}
            className='w-full py-3.5 rounded-2xl bg-white text-gray-900 font-semibold text-sm disabled:opacity-40 transition-opacity'
          >
            {loading ? 'Verifying…' : 'Enter Kitchen'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Kitchen Order Card ───────────────────────────────────────────

function KitchenCard({
  order,
  slug,
  token,
  onUpdated,
}: {
  order: DashboardOrder;
  slug: string;
  token: string;
  onUpdated: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const items = order.items_snapshot?.items ?? [];

  async function advance() {
    const next: Record<OrderStatus, OrderStatus | null> = {
      accepted: 'preparing',
      preparing: 'ready',
      ready: null,
      pending_verification: null,
      served: null,
      canceled: null,
    };
    const nextStatus = next[order.status];
    if (!nextStatus) return;
    setLoading(true);
    try {
      await updateKitchenOrderStatus(slug, order.id, nextStatus, token);
      onUpdated();
    } finally {
      setLoading(false);
    }
  }

  const nextLabel: Partial<Record<OrderStatus, string>> = {
    accepted: 'Start Preparing',
    preparing: 'Mark Ready',
  };

  return (
    <div className={`rounded-2xl border-2 p-4 space-y-3 transition-colors ${urgencyClass(order.created_at)}`}>
      {/* Header */}
      <div className='flex items-start justify-between gap-2'>
        <div>
          <span className='text-white font-bold text-2xl tracking-wider'>#{order.short_code}</span>
          {order.table_number && (
            <p className='text-gray-400 text-sm mt-0.5'>📍 {order.table_number}</p>
          )}
        </div>
        <div className='text-right'>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
            order.status === 'accepted' ? 'bg-blue-900 text-blue-300' :
            order.status === 'preparing' ? 'bg-purple-900 text-purple-300' :
            'bg-green-900 text-green-300'
          }`}>
            {order.status === 'accepted' ? 'New' : order.status === 'preparing' ? 'Preparing' : 'Ready'}
          </span>
          <p className='text-gray-500 text-xs mt-1 flex items-center gap-1 justify-end'>
            <Clock className='w-3 h-3' />
            {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
          </p>
        </div>
      </div>

      {/* Items — large text for kitchen readability */}
      <div className='space-y-2 border-t border-gray-700 pt-3'>
        {items.map((item, idx) => (
          <div key={idx}>
            <p className='text-white font-semibold text-base'>
              <span className='text-gray-400 mr-2'>{item.quantity}×</span>{item.name}
            </p>
            {item.special_instructions && (
              <p className='text-amber-400 text-sm ml-6'>⚠ {item.special_instructions}</p>
            )}
          </div>
        ))}
      </div>

      {/* Order-level instructions */}
      {order.special_instructions && (
        <p className='text-amber-300 text-sm bg-amber-950/40 rounded-xl px-3 py-2'>
          📝 {order.special_instructions}
        </p>
      )}

      {/* Action */}
      {nextLabel[order.status] && (
        <button
          onClick={advance}
          disabled={loading}
          className='w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors disabled:opacity-40 flex items-center justify-center gap-2'
        >
          <CheckCircle2 className='w-4 h-4' />
          {loading ? 'Updating…' : nextLabel[order.status]}
        </button>
      )}
      {order.status === 'ready' && (
        <div className='flex items-center justify-center gap-2 py-2 text-green-400 font-semibold text-sm'>
          <Bell className='w-4 h-4' />
          Waiting for pickup
        </div>
      )}
    </div>
  );
}

// ─── Main Kitchen Display ─────────────────────────────────────────

export function KitchenDisplay({ slug }: { slug: string }) {
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? sessionStorage.getItem(TOKEN_KEY(slug)) : null,
  );
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const prevCountRef = useRef(0);
  const esRef = useRef<SSEClient | null>(null);

  const fetchOrders = useCallback(async (t: string) => {
    try {
      const data = await getKitchenOrders(slug, t);
      setOrders(data);
      return data;
    } catch {
      // Token may have expired — clear it
      sessionStorage.removeItem(TOKEN_KEY(slug));
      setToken(null);
      return [];
    }
  }, [slug]);

  // Initial fetch + SSE subscription
  useEffect(() => {
    if (!token) return;

    setLoading(true);
    fetchOrders(token).then((data) => {
      prevCountRef.current = data.length;
      setLoading(false);
    });

    // SSE for live updates (fetch-based — see lib/sse.ts for the ngrok rationale)
    const es = createSSE(`${API_URL}/sse/branch/${slug}/kitchen`);
    esRef.current = es;

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event === 'connected') return;
        fetchOrders(token).then((updated) => {
          // Sound on new order arriving in kitchen
          if (updated.length > prevCountRef.current) playBeep();
          prevCountRef.current = updated.length;
        });
      } catch { /* ignore */ }
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [token, slug, fetchOrders]);

  if (!token) {
    return <PinScreen slug={slug} onSuccess={(t) => setToken(t)} />;
  }

  const accepted = orders.filter((o) => o.status === 'accepted');
  const preparing = orders.filter((o) => o.status === 'preparing');
  const ready = orders.filter((o) => o.status === 'ready');

  return (
    <div className='min-h-screen bg-gray-950 text-white'>
      {/* Header */}
      <header className='flex items-center justify-between px-6 py-4 border-b border-gray-800'>
        <div className='flex items-center gap-3'>
          <ChefHat className='w-6 h-6 text-gray-400' />
          <h1 className='font-bold text-lg'>Kitchen Display</h1>
          <span className='text-gray-500 text-sm'>· {slug}</span>
        </div>
        <div className='flex items-center gap-3'>
          <span className='text-gray-500 text-sm'>
            {orders.length} active {orders.length === 1 ? 'order' : 'orders'}
          </span>
          <button
            onClick={() => fetchOrders(token)}
            className='p-2 rounded-lg hover:bg-gray-800 transition-colors'
            title='Refresh'
          >
            <RefreshCw className='w-4 h-4 text-gray-400' />
          </button>
        </div>
      </header>

      {/* Board */}
      <main className='p-4 md:p-6'>
        {loading ? (
          <div className='flex items-center justify-center h-64'>
            <p className='text-gray-500'>Loading orders…</p>
          </div>
        ) : orders.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-64 gap-3'>
            <ChefHat className='w-12 h-12 text-gray-700' />
            <p className='text-gray-500 text-lg font-medium'>No active orders</p>
            <p className='text-gray-600 text-sm'>New orders will appear here automatically</p>
          </div>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-3 gap-4 items-start'>
            {/* New / Accepted */}
            <div className='space-y-3'>
              <h2 className='text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2'>
                New
                {accepted.length > 0 && (
                  <span className='bg-blue-900 text-blue-300 text-xs font-bold px-2 py-0.5 rounded-full'>{accepted.length}</span>
                )}
              </h2>
              {accepted.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-gray-800 p-6 text-center'>
                  <p className='text-gray-600 text-sm'>No new orders</p>
                </div>
              ) : accepted.map((o) => (
                <KitchenCard key={o.id} order={o} slug={slug} token={token} onUpdated={() => fetchOrders(token)} />
              ))}
            </div>

            {/* Preparing */}
            <div className='space-y-3'>
              <h2 className='text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2'>
                Preparing
                {preparing.length > 0 && (
                  <span className='bg-purple-900 text-purple-300 text-xs font-bold px-2 py-0.5 rounded-full'>{preparing.length}</span>
                )}
              </h2>
              {preparing.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-gray-800 p-6 text-center'>
                  <p className='text-gray-600 text-sm'>Nothing preparing</p>
                </div>
              ) : preparing.map((o) => (
                <KitchenCard key={o.id} order={o} slug={slug} token={token} onUpdated={() => fetchOrders(token)} />
              ))}
            </div>

            {/* Ready */}
            <div className='space-y-3'>
              <h2 className='text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2'>
                Ready
                {ready.length > 0 && (
                  <span className='bg-green-900 text-green-300 text-xs font-bold px-2 py-0.5 rounded-full'>{ready.length}</span>
                )}
              </h2>
              {ready.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-gray-800 p-6 text-center'>
                  <p className='text-gray-600 text-sm'>Nothing ready yet</p>
                </div>
              ) : ready.map((o) => (
                <KitchenCard key={o.id} order={o} slug={slug} token={token} onUpdated={() => fetchOrders(token)} />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
