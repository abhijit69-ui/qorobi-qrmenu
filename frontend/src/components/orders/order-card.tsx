'use client';

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  Clock, MapPin, ChefHat, CheckCircle2, XCircle, Utensils,
  FileText, Printer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/utils';
import { printReceipt } from '@/lib/print-receipt';
import type { DashboardOrder } from '@/lib/api/orders-dashboard';
import type { OrderStatus } from '@/types/order';

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending_verification: 'bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800',
  accepted: 'bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-800',
  preparing: 'bg-purple-50 border-purple-200 dark:bg-purple-950/40 dark:border-purple-800',
  ready: 'bg-green-50 border-green-200 dark:bg-green-950/40 dark:border-green-800',
  served: 'bg-gray-50 border-gray-200 dark:bg-gray-800/40 dark:border-gray-700',
  canceled: 'bg-red-50 border-red-200 dark:bg-red-950/40 dark:border-red-800',
};

const STATUS_BADGE: Record<OrderStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending_verification: { label: 'Pending', variant: 'outline' },
  accepted: { label: 'Accepted', variant: 'default' },
  preparing: { label: 'Preparing', variant: 'default' },
  ready: { label: 'Ready', variant: 'default' },
  served: { label: 'Served', variant: 'secondary' },
  canceled: { label: 'Canceled', variant: 'destructive' },
};

interface OrderCardProps {
  order: DashboardOrder;
  currency: string;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
  loading?: boolean;
  branchName?: string;
}

export function OrderCard({ order, currency, onStatusChange, loading, branchName }: OrderCardProps) {
  const [open, setOpen] = useState(false);
  const items = order.items_snapshot?.items ?? [];
  const elapsed = formatDistanceToNow(new Date(order.created_at), { addSuffix: true });
  const badge = STATUS_BADGE[order.status];
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const hasNotes = !!order.special_instructions || items.some((i) => i.special_instructions);

  // Compute totals from snapshot. This ensures the cashier always sees the
  // tax-inclusive amount the customer needs to pay, including for legacy
  // orders whose stored total_amount predates the tax-inclusive calculation.
  const subtotal = items.reduce(
    (sum, i) => sum + parseFloat(i.price) * i.quantity,
    0,
  );
  const totalTax = items.reduce(
    (sum, i) =>
      sum + parseFloat(i.price) * (parseFloat(i.tax_percent) / 100) * i.quantity,
    0,
  );
  const grandTotal = subtotal + totalTax;

  function act(status: OrderStatus) {
    onStatusChange(order.id, status);
    setOpen(false);
  }

  function handlePrint() {
    printReceipt(order, currency, branchName);
  }

  return (
    <>
      {/* ── Compact Card ── */}
      <div
        className={`rounded-xl border cursor-pointer group transition-shadow hover:shadow-md ${STATUS_COLORS[order.status]}`}
        onClick={() => setOpen(true)}
        role='button'
        aria-label={`Order ${order.short_code} — tap for details`}
      >
        {/* Main content */}
        <div className='px-3 py-2.5 space-y-2'>
          {/* Row 1: code + badge + total */}
          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-1.5 min-w-0'>
              <span className='font-bold text-sm tracking-wider text-gray-900 dark:text-gray-100'>#{order.short_code}</span>
              <Badge variant={badge.variant} className='text-[10px] px-1.5 py-0'>{badge.label}</Badge>
              {hasNotes && <FileText className='w-3 h-3 text-gray-400 dark:text-gray-500 shrink-0' />}
            </div>
            <span className='font-semibold text-sm shrink-0 text-gray-900 dark:text-gray-100'>
              {formatCurrency(grandTotal, currency)}
            </span>
          </div>

          {/* Row 2: table + item count + time */}
          <div className='flex items-center justify-between text-xs text-gray-500 dark:text-gray-400'>
            <div className='flex items-center gap-2'>
              {order.table_number && (
                <span className='flex items-center gap-1'>
                  <MapPin className='w-3 h-3' />{order.table_number}
                </span>
              )}
              <span>{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
            </div>
            <span className='flex items-center gap-1'>
              <Clock className='w-3 h-3' />{elapsed}
            </span>
          </div>
        </div>

        {/* Click hint */}
        <div className='px-3 pb-1 text-[10px] text-gray-400 group-hover:text-gray-500 transition-colors text-center'>
          Tap to view full order details
        </div>

        {/* Action bar */}
        <div
          className='border-t px-3 py-1.5 flex items-center gap-1'
          onClick={(e) => e.stopPropagation()}
        >
          <ActionButtons order={order} onAct={act} onPrint={handlePrint} loading={loading} />
        </div>
      </div>

      {/* ── Detail Modal ── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='max-w-sm'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <span>Order #{order.short_code}</span>
              <Badge variant={badge.variant} className='text-xs'>{badge.label}</Badge>
            </DialogTitle>
          </DialogHeader>

          <div className='space-y-3 text-sm'>
            {/* Meta */}
            <div className='flex items-center justify-between text-xs text-gray-500'>
              <span className='flex items-center gap-1'><Clock className='w-3 h-3' />{elapsed}</span>
              {order.table_number && (
                <span className='flex items-center gap-1'><MapPin className='w-3 h-3' />{order.table_number}</span>
              )}
            </div>

            <Separator />

            {/* Items */}
            <div className='space-y-2'>
              {items.map((item, idx) => {
                const base = parseFloat(item.price) * item.quantity;
                const tax = base * (parseFloat(item.tax_percent) / 100);
                return (
                  <div key={idx}>
                    <div className='flex justify-between'>
                      <span className='font-medium'>{item.quantity}× {item.name}</span>
                      <div className='text-right'>
                        <span className='text-gray-600'>{formatCurrency(base + tax, currency)}</span>
                        {tax > 0 && (
                          <p className='text-xs text-gray-400'>incl. {formatCurrency(tax, currency)} tax</p>
                        )}
                      </div>
                    </div>
                    {item.special_instructions && (
                      <p className='text-xs text-gray-400 italic mt-0.5 ml-3'>
                        ↳ {item.special_instructions}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <Separator />

            {/* Totals breakdown */}
            <div className='space-y-1'>
              <div className='flex justify-between text-xs text-gray-500'>
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, currency)}</span>
              </div>
              {totalTax > 0 && (
                <div className='flex justify-between text-xs text-gray-500'>
                  <span>Tax</span>
                  <span>{formatCurrency(totalTax, currency)}</span>
                </div>
              )}
              <div className='flex justify-between font-semibold pt-1 border-t'>
                <span>Total</span>
                <span>{formatCurrency(grandTotal, currency)}</span>
              </div>
            </div>

            {/* Order-level notes */}
            {order.special_instructions && (
              <p className='text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2'>
                📝 {order.special_instructions}
              </p>
            )}

            {/* Actions */}
            <div className='flex gap-2 pt-1'>
              <ActionButtons order={order} onAct={act} onPrint={handlePrint} loading={loading} />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Shared action buttons ──
function ActionButtons({
  order,
  onAct,
  onPrint,
  loading,
}: {
  order: DashboardOrder;
  onAct: (s: OrderStatus) => void;
  onPrint?: () => void;
  loading?: boolean;
}) {
  const s = order.status;
  const sz = 'sm' as const;
  const showPrint = !!onPrint && (s === 'accepted' || s === 'preparing' || s === 'ready');

  return (
    <>
      {s === 'pending_verification' && (
        <>
          <Button size={sz} className='flex-1 gap-1 text-xs' onClick={() => onAct('accepted')} disabled={loading}>
            <CheckCircle2 className='w-3.5 h-3.5 shrink-0' />Accept
          </Button>
          <Button size={sz} variant='outline' className='gap-1 text-xs text-red-600 border-red-200 hover:bg-red-50' onClick={() => onAct('canceled')} disabled={loading}>
            <XCircle className='w-3.5 h-3.5 shrink-0' />Reject
          </Button>
        </>
      )}
      {s === 'accepted' && (
        <>
          <Button size={sz} variant='outline' className='flex-1 gap-1 text-xs' onClick={() => onAct('preparing')} disabled={loading}>
            <ChefHat className='w-3.5 h-3.5 shrink-0' />Preparing
          </Button>
          <Button size={sz} variant='outline' className='gap-1 text-xs text-red-600 border-red-200 hover:bg-red-50' onClick={() => onAct('canceled')} disabled={loading}>
            <XCircle className='w-3.5 h-3.5 shrink-0' />Cancel
          </Button>
        </>
      )}
      {s === 'preparing' && (
        <>
          <Button size={sz} variant='outline' className='flex-1 gap-1 text-xs' onClick={() => onAct('ready')} disabled={loading}>
            <CheckCircle2 className='w-3.5 h-3.5 shrink-0' />Mark Ready
          </Button>
          <Button size={sz} variant='outline' className='gap-1 text-xs text-red-600 border-red-200 hover:bg-red-50' onClick={() => onAct('canceled')} disabled={loading}>
            <XCircle className='w-3.5 h-3.5 shrink-0' />Cancel
          </Button>
        </>
      )}
      {s === 'ready' && (
        <Button size={sz} className='flex-1 gap-1 text-xs' onClick={() => onAct('served')} disabled={loading}>
          <Utensils className='w-3.5 h-3.5 shrink-0' />Mark Served
        </Button>
      )}
      {showPrint && (
        <Button
          size={sz}
          variant='ghost'
          className='px-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          onClick={onPrint}
          title='Print receipt'
        >
          <Printer className='w-3.5 h-3.5 shrink-0' />
        </Button>
      )}
    </>
  );
}
