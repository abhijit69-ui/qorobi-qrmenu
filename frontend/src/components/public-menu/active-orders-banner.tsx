'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, Bell } from 'lucide-react';
import { toast } from 'sonner';
import { getActiveOrdersForBranch, removeActiveOrder } from '@/lib/active-orders';
import { getOrderStatus } from '@/lib/api/orders';
import type { OrderStatus } from '@/types/order';

interface ActiveOrdersBannerProps {
  branchSlug: string;
  themeColor: string;
}

interface TrackedOrder {
  id: string;
  shortCode: string;
  status: OrderStatus;
}

const TERMINAL_STATUSES: OrderStatus[] = ['served', 'canceled'];
// Poll cadence — kept lazy on purpose. 'ready' is not time-critical to the second,
// and this endpoint hits Postgres only (no Redis), so 25s is plenty fresh while
// staying cheap. Adjust here if you want snappier or more frugal.
const POLL_INTERVAL_MS = 25_000;

/**
 * Soft chime to draw attention when the order is ready.
 * Uses Web Audio so we don't ship an audio file. Best-effort.
 */
function playReadyChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1318, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    // ignore — audio is a nicety
  }
}

export function ActiveOrdersBanner({ branchSlug, themeColor }: ActiveOrdersBannerProps) {
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  // Refs avoid stale-closure issues inside the polling interval.
  const ordersRef = useRef<TrackedOrder[]>([]);
  ordersRef.current = orders;

  useEffect(() => {
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    /**
     * Fetch each tracked order's current status, detect transitions,
     * and update banner state. Removes terminal orders from local
     * storage so they don't reappear on next mount.
     */
    async function pollOnce() {
      const tracked = ordersRef.current;
      if (tracked.length === 0) return;

      const results = await Promise.all(
        tracked.map(async (prev) => {
          try {
            const fresh = await getOrderStatus(prev.id);
            return { prev, next: fresh.status, ok: true as const };
          } catch {
            // Network blip / order not found — drop it from local storage
            return { prev, next: null, ok: false as const };
          }
        }),
      );

      if (cancelled) return;

      const nextList: TrackedOrder[] = [];
      for (const r of results) {
        if (!r.ok || r.next === null) {
          removeActiveOrder(r.prev.id);
          continue;
        }
        const transitioned = r.prev.status !== r.next;

        // Fire toasts on the transitions that matter to the customer.
        if (transitioned) {
          if (r.next === 'ready') {
            playReadyChime();
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([120, 60, 120]);
            }
            toast.success(`Order #${r.prev.shortCode} is ready!`, {
              description: 'Please collect it from the counter.',
              duration: 8000,
              action: {
                label: 'View',
                onClick: () => {
                  window.location.href = `/m/${branchSlug}/order/${r.prev.id}`;
                },
              },
            });
          } else if (r.next === 'canceled') {
            toast.info(`Order #${r.prev.shortCode} was canceled.`, {
              duration: 6000,
            });
          }
        }

        if (TERMINAL_STATUSES.includes(r.next)) {
          // Drop terminal orders so we don't keep polling them.
          removeActiveOrder(r.prev.id);
        } else {
          nextList.push({ id: r.prev.id, shortCode: r.prev.shortCode, status: r.next });
        }
      }

      setOrders(nextList);
    }

    /**
     * Initial bootstrap from local storage. We do one status fetch up
     * front so the banner reflects current state and we have a baseline
     * for transition detection.
     */
    async function bootstrap() {
      const stored = getActiveOrdersForBranch(branchSlug);
      if (stored.length === 0) return;

      const initial = await Promise.all(
        stored.map(async (o) => {
          try {
            const fresh = await getOrderStatus(o.id);
            return { id: o.id, shortCode: o.shortCode, status: fresh.status };
          } catch {
            removeActiveOrder(o.id);
            return null;
          }
        }),
      );

      if (cancelled) return;

      const live = initial
        .filter((o): o is TrackedOrder => o !== null)
        .filter((o) => {
          if (TERMINAL_STATUSES.includes(o.status)) {
            removeActiveOrder(o.id);
            return false;
          }
          return true;
        });

      setOrders(live);
    }

    function startPolling() {
      if (intervalId !== null) return;
      intervalId = setInterval(pollOnce, POLL_INTERVAL_MS);
    }

    function stopPolling() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    /**
     * Pause polling when the tab is hidden — saves battery, avoids
     * mobile background throttling weirdness, and (in our case) avoids
     * pointless Postgres queries while nobody's looking. Resume + immediate
     * poll on becoming visible so the user catches up instantly.
     */
    function onVisibilityChange() {
      if (document.hidden) {
        stopPolling();
      } else {
        pollOnce();
        startPolling();
      }
    }

    bootstrap().then(() => {
      if (cancelled) return;
      if (!document.hidden) startPolling();
    });

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      stopPolling();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [branchSlug]);

  if (orders.length === 0) return null;

  // Show a soft "Ready" pulse on the chip if any of them flipped to ready,
  // so the banner reflects the toast even after the toast disappears.
  const hasReady = orders.some((o) => o.status === 'ready');

  return (
    <div className='max-w-lg mx-auto px-4 pt-4'>
      <div className='rounded-2xl px-4 py-3 text-white text-sm' style={{ backgroundColor: themeColor }}>
        <div className='flex items-center gap-2'>
          {hasReady ? (
            <Bell className='w-4 h-4 shrink-0 animate-pulse' />
          ) : (
            <ClipboardList className='w-4 h-4 shrink-0' />
          )}
          <span className='font-medium'>
            {hasReady
              ? `Your order is ready!`
              : `You have ${orders.length} active order${orders.length > 1 ? 's' : ''}`}
          </span>
        </div>
        <div className='flex flex-wrap gap-2 mt-2'>
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/m/${branchSlug}/order/${o.id}`}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                o.status === 'ready'
                  ? 'bg-white text-gray-900 hover:bg-white/90'
                  : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              #{o.shortCode}
              {o.status === 'ready' && <span className='text-[10px] font-bold'>READY</span>}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
