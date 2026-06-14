'use client';

import { useEffect, useRef, useState } from 'react';
import { ShoppingBag, RefreshCw, Volume2, VolumeX, Bell, BellOff, Search, X, ShoppingCart, PauseCircle } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/page-header';
import { OrderCard } from '@/components/orders/order-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentBranch, useCurrentBusiness, useBusinesses, useBranches, useUpdateBranch } from '@/hooks/use-businesses';
import { useOrders, useOrdersSSE, useUpdateOrderStatus } from '@/hooks/use-orders';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import type { OrderStatus } from '@/types/order';
import type { DashboardOrder } from '@/lib/api/orders-dashboard';

const STATUS_COLUMNS: { key: OrderStatus; label: string }[] = [
  { key: 'pending_verification', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
];

function playNotificationSound() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => ctx.close().catch(() => {}), 600);
  } catch {
    // AudioContext not available (SSR or blocked)
  }
}

export default function OrdersPage() {
  const currentBusiness = useCurrentBusiness();
  const currentBranch = useCurrentBranch();
  useBusinesses();
  useBranches(currentBusiness?.id ?? null);

  const branchId = currentBranch?.id ?? null;
  const branchSlug = currentBranch?.slug ?? null;
  const businessId = currentBusiness?.id ?? '';

  const { data: orders = [], isLoading, refetch } = useOrders(branchId);
  const { mutate: changeStatus, isPending } = useUpdateOrderStatus(branchId ?? '');
  const { mutate: updateBranch, isPending: isTogglingOrdering } = useUpdateBranch(businessId);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const prevCountRef = useRef<number>(0);
  const { permission, isSubscribing, subscribe, unsubscribe } = usePushNotifications(branchId);

  function handleOrderingToggle() {
    if (!branchId || !currentBranch) return;
    updateBranch(
      { branchId, payload: { ordering_enabled: !currentBranch.ordering_enabled } },
      { onSuccess: undefined }, // toast already handled in useUpdateBranch
    );
  }

  // Debounce search input by 300ms
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // SSE for live updates
  useOrdersSSE(branchId, branchSlug);

  // Sound on new pending_verification orders
  useEffect(() => {
    const pendingCount = orders.filter((o) => o.status === 'pending_verification').length;
    if (pendingCount > prevCountRef.current && soundEnabled) {
      playNotificationSound();
    }
    prevCountRef.current = pendingCount;
  }, [orders, soundEnabled]);

  function handleStatusChange(orderId: string, status: OrderStatus) {
    if (!branchId) return;
    changeStatus({ orderId, status });
  }

  const currency = currentBranch?.currency ?? 'USD';

  const columnOrders = (status: OrderStatus): DashboardOrder[] =>
    orders
      .filter((o) => {
        if (o.status !== status) return false;
        if (!searchQuery) return true;
        return (
          o.short_code.toLowerCase().includes(searchQuery) ||
          o.order_number.toLowerCase().includes(searchQuery) ||
          (o.table_number?.toLowerCase().includes(searchQuery) ?? false)
        );
      })
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  return (
    <div className='flex flex-col min-h-full'>
      <PageHeader
        title='Orders'
        description='Live order queue — updates in real time'
        actions={
          <div className='flex items-center gap-2'>
            {/* Search */}
            <div className='relative'>
              <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none' />
              <input
                type='text'
                placeholder='Search order…'
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className='h-9 pl-8 pr-7 text-sm rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-ring w-44'
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput('')}
                  className='absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                >
                  <X className='w-3.5 h-3.5' />
                </button>
              )}
            </div>
            <Button
              variant='ghost'
              size='icon'
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? 'Mute notifications' : 'Enable notifications'}
            >
              {soundEnabled ? <Volume2 className='w-4 h-4' /> : <VolumeX className='w-4 h-4' />}
            </Button>
            {permission !== 'unsupported' && (
              <Button
                variant='ghost'
                size='icon'
                onClick={permission === 'granted' ? unsubscribe : subscribe}
                disabled={isSubscribing || permission === 'denied'}
                title={
                  permission === 'granted'
                    ? 'Disable push notifications'
                    : permission === 'denied'
                    ? 'Push notifications blocked — allow in browser settings'
                    : 'Enable push notifications (works when app is in background)'
                }
                className='hidden'
              >
                {permission === 'granted' ? <Bell className='w-4 h-4 text-amber-500' /> : <BellOff className='w-4 h-4' />}
              </Button>
            )}
            {/* Ordering toggle — lets owner pause/resume without going to Branch Settings */}
            {currentBranch && (
              <Button
                variant={currentBranch.ordering_enabled ? 'outline' : 'destructive'}
                size='sm'
                onClick={handleOrderingToggle}
                disabled={isTogglingOrdering}
                title={
                  currentBranch.ordering_enabled
                    ? 'Ordering is ON — click to pause new orders'
                    : 'Ordering is PAUSED — click to resume accepting orders'
                }
                className='gap-1.5'
              >
                {currentBranch.ordering_enabled ? (
                  <>
                    <ShoppingCart className='w-3.5 h-3.5' />
                    <span className='hidden sm:inline'>Taking Orders</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className='w-3.5 h-3.5' />
                    <span className='hidden sm:inline'>Orders Paused</span>
                  </>
                )}
              </Button>
            )}
            <Button variant='outline' size='sm' onClick={() => refetch()} className='gap-1.5'>
              <RefreshCw className='w-3.5 h-3.5' />
              Refresh
            </Button>
          </div>
        }
      />

      <div className='p-4 md:p-6 flex-1'>
        {/* Ordering-paused banner */}
        {currentBranch && !currentBranch.ordering_enabled && (
          <div className='flex items-center justify-between gap-3 mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm'>
            <div className='flex items-center gap-2.5'>
              <PauseCircle className='w-4 h-4 shrink-0 text-amber-500' />
              <span>
                In-app ordering is <strong>paused</strong> for{' '}
                <strong>{currentBranch.name}</strong> — customers cannot place new orders right now.
              </span>
            </div>
            <Button
              size='sm'
              variant='outline'
              onClick={handleOrderingToggle}
              disabled={isTogglingOrdering}
              className='shrink-0 border-amber-300 text-amber-800 hover:bg-amber-100'
            >
              Resume Ordering
            </Button>
          </div>
        )}
        {!currentBranch ? (
          <div className='flex flex-col items-center justify-center h-64 text-center'>
            <ShoppingBag className='w-10 h-10 text-muted-foreground mb-3' />
            <p className='text-sm text-muted-foreground'>Select a branch to view orders</p>
          </div>
        ) : isLoading ? (
          <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className='space-y-3'>
                <Skeleton className='h-6 w-24 rounded-lg' />
                <Skeleton className='h-48 rounded-2xl' />
              </div>
            ))}
          </div>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start'>
            {STATUS_COLUMNS.map(({ key, label }) => {
              const col = columnOrders(key);
              return (
                <div key={key} className='space-y-3'>
                  {/* Column header */}
                  <div className='flex items-center justify-between'>
                    <h2 className='text-sm font-semibold text-gray-700'>{label}</h2>
                    {col.length > 0 && (
                      <span className='text-xs font-bold bg-gray-100 text-gray-600 rounded-full px-2 py-0.5'>
                        {col.length}
                      </span>
                    )}
                  </div>

                  {/* Orders */}
                  {col.length === 0 ? (
                    <div className='rounded-2xl border border-dashed border-gray-200 p-6 text-center'>
                      <p className='text-xs text-gray-400'>No orders</p>
                    </div>
                  ) : (
                    col.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        currency={currency}
                        onStatusChange={handleStatusChange}
                        loading={isPending}
                      />
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
