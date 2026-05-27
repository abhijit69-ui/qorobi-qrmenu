'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList } from 'lucide-react';
import { getActiveOrdersForBranch, removeActiveOrder } from '@/lib/active-orders';
import { getOrderStatus } from '@/lib/api/orders';

interface ActiveOrdersBannerProps {
  branchSlug: string;
  themeColor: string;
}

export function ActiveOrdersBanner({ branchSlug, themeColor }: ActiveOrdersBannerProps) {
  const [activeOrders, setActiveOrders] = useState<{ id: string; shortCode: string }[]>([]);

  useEffect(() => {
    async function checkOrders() {
      const stored = getActiveOrdersForBranch(branchSlug);
      if (stored.length === 0) return;

      // Verify which orders are still active by checking their status
      const stillActive: { id: string; shortCode: string }[] = [];
      await Promise.all(
        stored.map(async (o) => {
          try {
            const order = await getOrderStatus(o.id);
            const terminalStatuses = ['served', 'canceled'];
            if (!terminalStatuses.includes(order.status)) {
              stillActive.push({ id: o.id, shortCode: o.shortCode });
            } else {
              removeActiveOrder(o.id);
            }
          } catch {
            // Order not found — remove from storage
            removeActiveOrder(o.id);
          }
        }),
      );
      setActiveOrders(stillActive);
    }

    checkOrders();
  }, [branchSlug]);

  if (activeOrders.length === 0) return null;

  return (
    <div className='max-w-lg mx-auto px-4 pt-4'>
      <div className='rounded-2xl px-4 py-3 text-white text-sm' style={{ backgroundColor: themeColor }}>
        <div className='flex items-center gap-2'>
          <ClipboardList className='w-4 h-4 shrink-0' />
          <span className='font-medium'>
            You have {activeOrders.length} active order{activeOrders.length > 1 ? 's' : ''}
          </span>
        </div>
        <div className='flex flex-wrap gap-2 mt-2'>
          {activeOrders.map((o) => (
            <Link
              key={o.id}
              href={`/m/${branchSlug}/order/${o.id}`}
              className='inline-flex items-center gap-1 bg-white/20 hover:bg-white/30 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors'
            >
              #{o.shortCode}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
