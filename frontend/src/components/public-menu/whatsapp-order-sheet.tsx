'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minus, Plus, Trash2, Clock } from 'lucide-react';
import { useCartStore } from '@/stores/cart-store';
import { WA_LABELS } from '@/lib/constants';
import { buildWhatsAppMessage, isCurrentlyOpen } from '@/lib/utils';
import type { WhatsAppConfigPublic } from '@/types/public-menu';

interface WhatsAppOrderSheetProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  themeColor: string;
  lang: string;
  timezone: string;
  waConfig: WhatsAppConfigPublic;
  /** When true, render a secondary "Place order in-app" CTA below the WA button. */
  inAppAlsoEnabled: boolean;
  onOpenInApp: (prefill?: { tableOrName: string; note: string }) => void;
}

type OrderType = 'dine_in' | 'takeaway' | 'delivery';

function fmt(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function WhatsAppOrderSheet({
  open,
  onClose,
  currency,
  themeColor,
  lang,
  timezone,
  waConfig,
  inAppAlsoEnabled,
  onOpenInApp,
}: WhatsAppOrderSheetProps) {
  const items     = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQuantity); // handles remove when qty → 0
  const clearCart = useCartStore((s) => s.clearCart);

  const subtotal   = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalTax   = items.reduce((sum, i) => sum + i.price * (i.tax_percent / 100) * i.quantity, 0);
  const totalPrice = subtotal + totalTax;

  const t = WA_LABELS[lang] ?? WA_LABELS['en'];

  const enabledTypes = (waConfig.order_types ?? ['dine_in']) as OrderType[];
  const defaultType = enabledTypes.includes('dine_in') ? 'dine_in' : enabledTypes[0];
  const [orderType, setOrderType] = useState<OrderType>(defaultType);
  const [tableOrName, setTableOrName] = useState('');
  const [note, setNote] = useState('');
  const sheetRef = useRef<HTMLDivElement>(null);

  // Reset state whenever sheet opens
  useEffect(() => {
    if (open) {
      setOrderType(defaultType);
      setTableOrName('');
      setNote('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Escape key to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const currentlyClosed =
    waConfig.business_hours_enabled &&
    !isCurrentlyOpen(waConfig.business_hours, timezone);

  // Find today's opening time for the closed notice
  function nextOpenTime(): string | null {
    if (!waConfig.business_hours_enabled) return null;
    const dayKey = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short' })
      .format(new Date()).toLowerCase().slice(0, 3);
    return waConfig.business_hours[dayKey]?.open ?? null;
  }

  const orderTypeLabels: Record<OrderType, string> = {
    dine_in:  t.dine_in,
    takeaway: t.takeaway,
    delivery: t.delivery,
  };

  function handleOrderViaWhatsApp() {
    const message = buildWhatsAppMessage({
      greeting: waConfig.greeting,
      items: items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        price: i.price,
        tax_percent: i.tax_percent,
      })),
      currency,
      orderType,
      tableOrName,
      note,
      orderTypeLabel: orderTypeLabels[orderType],
    });

    // Use api.whatsapp.com/send, NOT wa.me — the wa.me redirect corrupts UTF-8
    // emoji in the `text` param; this endpoint passes the bytes through intact.
    const url = `https://api.whatsapp.com/send?phone=${waConfig.phone_number}&text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');

    // Close sheet and clear cart after handing off to WhatsApp.
    // 400ms delay so the tab switch happens before the sheet animates out —
    // avoids a jarring layout flash if the user immediately switches back.
    setTimeout(() => {
      onClose();
      clearCart();
    }, 400);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className='fixed inset-0 z-50 flex items-end justify-center'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <motion.div className='absolute inset-0 bg-black/50' onClick={onClose} />

          {/* Sheet */}
          <motion.div
            ref={sheetRef}
            role='dialog'
            aria-modal='true'
            aria-label={t.cart_title}
            className='relative w-full max-w-lg bg-white rounded-t-3xl flex flex-col max-h-[92vh]'
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            drag='y'
            dragConstraints={{ top: 0 }}
            dragElastic={0.1}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 500) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className='flex justify-center pt-3 pb-1 shrink-0'>
              <div className='w-10 h-1 rounded-full bg-gray-200' />
            </div>

            {/* Header */}
            <div className='flex items-center justify-between px-5 py-3 shrink-0 border-b'>
              <h2 className='font-bold text-lg text-gray-900'>{t.cart_title}</h2>
              <button
                onClick={onClose}
                className='p-1.5 rounded-full hover:bg-gray-100 transition-colors'
                aria-label='Close'
              >
                <X className='w-5 h-5 text-gray-500' />
              </button>
            </div>

            {/* Scrollable content */}
            <div className='flex-1 overflow-y-auto'>
              {items.length === 0 ? (
                /* Empty state */
                <div className='flex flex-col items-center justify-center py-20 text-center px-6'>
                  <p className='text-4xl mb-3'>🛒</p>
                  <p className='text-gray-500 font-medium'>{t.empty_cart}</p>
                </div>
              ) : (
                <div className='px-5 py-4 space-y-5'>
                  {/* Item list with inline ± controls */}
                  <div className='space-y-3'>
                    {items.map((item) => {
                      const lineBase = item.price * item.quantity;
                      const lineTax  = item.price * (item.tax_percent / 100) * item.quantity;
                      return (
                        <div key={item.menu_item_id} className='flex items-center gap-3'>
                          <div className='flex-1 min-w-0'>
                            <p className='font-medium text-sm text-gray-900 truncate'>{item.name}</p>
                            <p className='text-sm text-gray-500'>
                              {fmt(lineBase, currency)}
                              {item.tax_percent > 0 && (
                                <span className='text-xs text-gray-400 ml-1'>
                                  +{fmt(lineTax, currency)} tax
                                </span>
                              )}
                            </p>
                          </div>
                          <div className='flex items-center gap-2 shrink-0'>
                            <button
                              onClick={() => updateQty(item.menu_item_id, item.quantity - 1)}
                              className='w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors'
                              aria-label='Decrease'
                            >
                              {item.quantity === 1
                                ? <Trash2 className='w-3.5 h-3.5 text-red-400' />
                                : <Minus className='w-3.5 h-3.5 text-gray-600' />}
                            </button>
                            <span className='w-5 text-center font-semibold text-sm'>{item.quantity}</span>
                            <button
                              onClick={() => updateQty(item.menu_item_id, item.quantity + 1)}
                              className='w-7 h-7 rounded-full flex items-center justify-center text-white active:scale-95'
                              style={{ backgroundColor: themeColor }}
                              aria-label='Increase'
                            >
                              <Plus className='w-3.5 h-3.5' />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Price breakdown + total */}
                  <div className='space-y-1.5 pt-2 border-t border-dashed'>
                    <div className='flex justify-between text-sm text-gray-500'>
                      <span>Subtotal</span>
                      <span>{fmt(subtotal, currency)}</span>
                    </div>
                    {totalTax > 0 && (
                      <div className='flex justify-between text-sm text-gray-500'>
                        <span>Tax</span>
                        <span>{fmt(totalTax, currency)}</span>
                      </div>
                    )}
                    <div className='flex justify-between items-center pt-1 border-t border-dashed'>
                      <span className='font-bold text-sm text-gray-900'>{t.cart_total}</span>
                      <span className='font-bold text-base' style={{ color: themeColor }}>
                        {fmt(totalPrice, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Order type selector */}
                  <div className='space-y-2'>
                    <p className='text-sm font-semibold text-gray-700'>{t.order_type}</p>
                    <div className='flex gap-2'>
                      {enabledTypes.map((type) => (
                        <button
                          key={type}
                          onClick={() => setOrderType(type)}
                          className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                            orderType === type
                              ? 'text-white border-transparent'
                              : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-300'
                          }`}
                          style={orderType === type ? { backgroundColor: themeColor } : undefined}
                        >
                          {orderTypeLabels[type]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Table / Name — shown only for dine-in */}
                  {orderType === 'dine_in' && (
                    <div className='space-y-1.5'>
                      <label className='text-sm font-medium text-gray-700'>
                        {t.table_name}{' '}
                        <span className='text-gray-400 font-normal text-xs'>(optional)</span>
                      </label>
                      <input
                        type='text'
                        value={tableOrName}
                        onChange={(e) => setTableOrName(e.target.value)}
                        placeholder='e.g. Table 5, Near window'
                        maxLength={50}
                        className='w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0'
                        style={{ '--tw-ring-color': themeColor } as React.CSSProperties}
                      />
                    </div>
                  )}

                  {/* Note */}
                  <div className='space-y-1.5'>
                    <label className='text-sm font-medium text-gray-700'>
                      {t.note}{' '}
                      <span className='text-gray-400 font-normal text-xs'>(optional)</span>
                    </label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder='Allergies, special requests…'
                      rows={2}
                      maxLength={300}
                      className='w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 resize-none'
                      style={{ '--tw-ring-color': themeColor } as React.CSSProperties}
                    />
                  </div>

                  {/* Business hours closed notice */}
                  {currentlyClosed && (
                    <div className='flex gap-2.5 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3'>
                      <Clock className='w-4 h-4 text-amber-500 shrink-0 mt-0.5' />
                      <div>
                        <p className='text-sm font-medium text-amber-800'>{t.closed_notice}</p>
                        {nextOpenTime() && (
                          <p className='text-xs text-amber-600 mt-0.5'>
                            Opens at {nextOpenTime()}
                          </p>
                        )}
                        <p className='text-xs text-amber-600 mt-0.5'>{t.closed_sub}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer CTAs */}
            <div className='px-5 py-4 border-t shrink-0 space-y-2.5'>
              {/* Primary — Order via WhatsApp */}
              <button
                onClick={handleOrderViaWhatsApp}
                disabled={items.length === 0}
                className='w-full py-3.5 rounded-2xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-40 transition-opacity active:scale-[0.98]'
                style={{ backgroundColor: '#25D366' }}
              >
                {/* WhatsApp logo mark */}
                <svg viewBox='0 0 24 24' fill='currentColor' className='w-5 h-5 shrink-0'>
                  <path d='M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z'/>
                </svg>
                {t.whatsapp_cta}
              </button>

              {/* Secondary — in-app (dual-mode branches only); only valid for dine-in */}
              {inAppAlsoEnabled && (
                <button
                  disabled={orderType !== 'dine_in'}
                  onClick={() => {
                    onClose();
                    onOpenInApp({ tableOrName, note });
                  }}
                  className='w-full py-3 rounded-2xl font-semibold text-sm border border-gray-200 text-gray-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:bg-gray-50'
                >
                  {t.inapp_cta}
                </button>
              )}

              {/* Clear cart */}
              {items.length > 0 && (
                <button
                  onClick={() => { clearCart(); onClose(); }}
                  className='w-full text-xs text-gray-400 hover:text-red-400 transition-colors py-1'
                >
                  {t.clear_cart}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
