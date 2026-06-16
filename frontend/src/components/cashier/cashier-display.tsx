'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ShoppingBag, RefreshCw, ShoppingCart, PauseCircle } from 'lucide-react';
import { OrderCard } from '@/components/orders/order-card';
import { createSSE, type SSEClient } from '@/lib/sse';
import type { DashboardOrder } from '@/lib/api/orders-dashboard';
import type { OrderStatus } from '@/types/order';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;
const SKIP_NGROK = { 'ngrok-skip-browser-warning': 'true' };
const TOKEN_KEY = (slug: string) => `cashier_token_${slug}`;

const STATUS_COLUMNS: { key: OrderStatus; label: string }[] = [
  { key: 'pending_verification', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
];

// ─── Cashier API (uses cashier JWT, not Clerk) ────────────────────

async function verifyCashierPin(slug: string, pin: string): Promise<string> {
  const res = await fetch(`${API_URL}/cashier/${slug}/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...SKIP_NGROK },
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? 'Invalid PIN');
  }
  return (await res.json()).access_token;
}

async function fetchCashierOrders(slug: string, token: string): Promise<DashboardOrder[]> {
  const res = await fetch(`${API_URL}/cashier/${slug}/orders`, {
    headers: { Authorization: `Bearer ${token}`, ...SKIP_NGROK },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
}

async function updateCashierOrderStatus(
  slug: string,
  orderId: string,
  status: OrderStatus,
  token: string,
): Promise<void> {
  await fetch(`${API_URL}/cashier/${slug}/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...SKIP_NGROK },
    body: JSON.stringify({ status }),
  });
}

async function toggleCashierOrdering(slug: string, token: string): Promise<boolean> {
  const res = await fetch(`${API_URL}/cashier/${slug}/ordering`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, ...SKIP_NGROK },
  });
  if (!res.ok) throw new Error('Failed to toggle ordering');
  return (await res.json()).ordering_enabled;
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
      const token = await verifyCashierPin(slug, pin);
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
            <ShoppingBag className='w-8 h-8 text-white' />
          </div>
          <h1 className='text-white text-xl font-bold'>Cashier</h1>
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
            {loading ? 'Verifying…' : 'Enter Cashier'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Main Cashier Display ─────────────────────────────────────────

export function CashierDisplay({ slug }: { slug: string }) {
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? sessionStorage.getItem(TOKEN_KEY(slug)) : null,
  );
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [currency, setCurrency] = useState('USD');
  const [branchName, setBranchName] = useState('');
  const [orderingEnabled, setOrderingEnabled] = useState(true);
  const [isTogglingOrdering, setIsTogglingOrdering] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const esRef = useRef<SSEClient | null>(null);

  // Fetch branch metadata once (public endpoint, no auth)
  useEffect(() => {
    fetch(`${API_URL}/public/branch/${slug}`, { headers: SKIP_NGROK })
      .then((r) => r.ok ? r.json() : null)
      .then((b) => {
        if (b?.currency) setCurrency(b.currency);
        if (b?.name) setBranchName(b.name);
        if (typeof b?.ordering_enabled === 'boolean') setOrderingEnabled(b.ordering_enabled);
      })
      .catch(() => {});
  }, [slug]);

  const loadOrders = useCallback(async (t: string) => {
    try {
      const data = await fetchCashierOrders(slug, t);
      setOrders(data);
    } catch {
      sessionStorage.removeItem(TOKEN_KEY(slug));
      setToken(null);
    }
  }, [slug]);

  useEffect(() => {
    if (!token) return;
    loadOrders(token);

    const es = createSSE(`${API_URL}/sse/branch/${slug}/orders`);
    esRef.current = es;
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event !== 'connected') loadOrders(token);
      } catch { /* ignore */ }
    };
    return () => { es.close(); esRef.current = null; };
  }, [token, slug, loadOrders]);

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    if (!token) return;
    setUpdatingId(orderId);
    try {
      await updateCashierOrderStatus(slug, orderId, status, token);
      await loadOrders(token);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleOrderingToggle() {
    if (!token) return;
    setIsTogglingOrdering(true);
    try {
      const next = await toggleCashierOrdering(slug, token);
      setOrderingEnabled(next);
    } catch {
      // silently ignore — no toast available outside React Query context
    } finally {
      setIsTogglingOrdering(false);
    }
  }

  if (!token) {
    return <PinScreen slug={slug} onSuccess={(t) => setToken(t)} />;
  }

  return (
    <div className='min-h-screen bg-background'>
      <header className='flex items-center justify-between px-6 py-4 border-b'>
        <div className='flex items-center gap-2'>
          <ShoppingBag className='w-5 h-5 text-muted-foreground' />
          <h1 className='font-semibold text-sm'>Cashier · {slug}</h1>
        </div>
        <div className='flex items-center gap-2'>
          {/* Ordering toggle — staff can pause/resume without needing owner dashboard access */}
          <button
            onClick={handleOrderingToggle}
            disabled={isTogglingOrdering}
            title={
              orderingEnabled
                ? 'Ordering is ON — tap to pause new orders'
                : 'Ordering is PAUSED — tap to resume accepting orders'
            }
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50',
              orderingEnabled
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200',
            ].join(' ')}
          >
            {orderingEnabled ? (
              <>
                <ShoppingCart className='w-3.5 h-3.5' />
                <span>Taking Orders</span>
              </>
            ) : (
              <>
                <PauseCircle className='w-3.5 h-3.5' />
                <span>Orders Paused</span>
              </>
            )}
          </button>
          <button
            onClick={() => loadOrders(token)}
            className='p-2 rounded-lg hover:bg-muted transition-colors'
            title='Refresh'
          >
            <RefreshCw className='w-4 h-4 text-muted-foreground' />
          </button>
        </div>
      </header>

      {/* Paused banner — visible reminder so staff don't forget they paused ordering */}
      {!orderingEnabled && (
        <div className='flex items-center justify-between gap-3 px-6 py-3 bg-red-50 border-b border-red-200 text-red-800 text-sm'>
          <div className='flex items-center gap-2'>
            <PauseCircle className='w-4 h-4 shrink-0 text-red-500' />
            <span>In-app ordering is <strong>paused</strong> — customers cannot place new orders.</span>
          </div>
          <button
            onClick={handleOrderingToggle}
            disabled={isTogglingOrdering}
            className='shrink-0 px-3 py-1 rounded-md bg-white border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-50 transition-colors'
          >
            Resume
          </button>
        </div>
      )}

      <main className='p-4 md:p-6'>
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4 items-start'>
          {STATUS_COLUMNS.map(({ key, label }) => {
            const col = orders.filter((o) => o.status === key);
            return (
              <div key={key} className='space-y-3'>
                <h2 className='text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2'>
                  {label}
                  {col.length > 0 && (
                    <span className='bg-muted text-foreground text-xs font-bold px-1.5 py-0.5 rounded-full'>
                      {col.length}
                    </span>
                  )}
                </h2>
                {col.length === 0 ? (
                  <div className='rounded-xl border border-dashed p-6 text-center'>
                    <p className='text-muted-foreground text-xs'>Empty</p>
                  </div>
                ) : col.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    currency={currency}
                    branchName={branchName}
                    onStatusChange={handleStatusChange}
                    loading={updatingId === o.id}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
