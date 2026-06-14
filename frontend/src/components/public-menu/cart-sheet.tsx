'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minus, Plus, Trash2, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useCartStore } from '@/stores/cart-store';
import { placeOrder } from '@/lib/api/orders';
import { saveActiveOrder } from '@/lib/active-orders';
import { formatCurrency } from '@/lib/utils';
import { INAPP_LABELS } from '@/lib/constants';

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  branchId: string;
  branchSlug: string;
  currency: string;
  themeColor: string;
  lang?: string;
  initialTableNumber?: string;
  initialSpecialInstructions?: string;
}

export function CartSheet({
  open,
  onClose,
  branchId,
  branchSlug,
  currency,
  themeColor,
  lang = 'en',
  initialTableNumber = '',
  initialSpecialInstructions = '',
}: CartSheetProps) {
  const L = INAPP_LABELS[lang] ?? INAPP_LABELS['en'];
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const totalPrice = useCartStore((s) => s.totalPrice());

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalTax = items.reduce((sum, i) => sum + i.price * (i.tax_percent / 100) * i.quantity, 0);

  const [step, setStep] = useState<'cart' | 'confirm'>('cart');
  const [tableNumber, setTableNumber] = useState(initialTableNumber);
  const [specialInstructions, setSpecialInstructions] = useState(initialSpecialInstructions);
  const [loading, setLoading] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const submittingRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Reset step on close; apply prefill values each time the sheet opens
  useEffect(() => {
    if (open) {
      setTableNumber(initialTableNumber);
      setSpecialInstructions(initialSpecialInstructions);
    } else {
      setStep('cart');
      setIdempotencyKey('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  async function handlePlaceOrder() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    try {
      const order = await placeOrder({
        branch_id: branchId,
        table_number: tableNumber.trim() || null,
        special_instructions: specialInstructions.trim() || null,
        idempotency_key: idempotencyKey,
        items: items.map((i) => ({
          menu_item_id: i.menu_item_id,
          quantity: i.quantity,
          special_instructions: i.special_instructions,
        })),
      });
      clearCart();
      onClose();
      saveActiveOrder({
        id: order.id,
        shortCode: order.short_code,
        branchSlug,
        placedAt: Date.now(),
      });
      // Warn if backend total differs from cart total (price changed since item was added)
      const backendTotal = parseFloat(order.total_amount);
      if (Math.abs(backendTotal - totalPrice) > 0.01) {
        toast.info(
          `Note: Your total was adjusted to ${formatCurrency(backendTotal, currency)} (prices may have updated).`,
        );
      }
      router.push(`/m/${branchSlug}/order/${order.id}`);
    } catch (err) {
      if (err instanceof Error && err.message.includes('currently unavailable')) {
        toast.error(err.message, { description: 'Please remove it from your cart and try again.' });
        setStep('cart');
      } else {
        toast.error(err instanceof Error ? err.message : 'Failed to place order');
      }
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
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
          <motion.div
            className='absolute inset-0 bg-black/50'
            onClick={onClose}
          />

          {/* Sheet */}
          <motion.div
            ref={sheetRef}
            role='dialog'
            aria-modal='true'
            aria-label={L.your_order}
            className='relative w-full max-w-lg bg-white rounded-t-3xl flex flex-col max-h-[90vh]'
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
            {/* Handle */}
            <div className='flex justify-center pt-3 pb-1 shrink-0'>
              <div className='w-10 h-1 rounded-full bg-gray-200' />
            </div>

            {/* Header */}
            <div className='flex items-center justify-between px-5 py-3 shrink-0 border-b'>
              <h2 className='font-bold text-lg text-gray-900'>
                {step === 'cart' ? L.your_order : L.confirm_order}
              </h2>
              <button
                onClick={onClose}
                className='p-1.5 rounded-full hover:bg-gray-100 transition-colors'
                aria-label='Close cart'
              >
                <X className='w-5 h-5 text-gray-500' />
              </button>
            </div>

            {/* Content */}
            <div className='flex-1 overflow-y-auto'>
              {step === 'cart' ? (
                <div className='px-5 py-4 space-y-3'>
                  {items.map((item) => (
                    <div key={item.menu_item_id} className='flex items-center gap-3'>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-sm text-gray-900 truncate'>{item.name}</p>
                        <p className='text-sm text-gray-500'>
                          {formatCurrency(item.price * item.quantity, currency)}
                          {item.tax_percent > 0 && (
                            <span className='text-xs text-gray-400 ml-1'>
                              +{formatCurrency(item.price * (item.tax_percent / 100) * item.quantity, currency)} {L.tax}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className='flex items-center gap-2 shrink-0'>
                        <button
                          onClick={() => updateQuantity(item.menu_item_id, item.quantity - 1)}
                          className='w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors'
                          aria-label='Decrease quantity'
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className='w-3.5 h-3.5 text-red-400' />
                          ) : (
                            <Minus className='w-3.5 h-3.5 text-gray-600' />
                          )}
                        </button>
                        <span className='w-6 text-center font-semibold text-sm'>{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.menu_item_id, item.quantity + 1)}
                          className='w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors'
                          aria-label='Increase quantity'
                        >
                          <Plus className='w-3.5 h-3.5 text-gray-600' />
                        </button>
                        <button
                          onClick={() => removeItem(item.menu_item_id)}
                          className='w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors ml-1'
                          aria-label='Remove item'
                        >
                          <X className='w-3.5 h-3.5 text-gray-400' />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='px-5 py-4 space-y-4'>
                  {/* Order summary */}
                  <div className='bg-gray-50 rounded-xl p-4 space-y-2'>
                    {items.map((item) => (
                      <div key={item.menu_item_id} className='flex justify-between text-sm'>
                        <span className='text-gray-600'>{item.quantity}× {item.name}</span>
                        <div className='text-right'>
                          <span className='font-medium'>{formatCurrency(item.price * item.quantity, currency)}</span>
                          {item.tax_percent > 0 && (
                            <p className='text-xs text-gray-400'>+{formatCurrency(item.price * (item.tax_percent / 100) * item.quantity, currency)} {L.tax}</p>
                          )}
                        </div>
                      </div>
                    ))}
                    <div className='border-t pt-2 space-y-1'>
                      <div className='flex justify-between text-sm text-gray-500'>
                        <span>{L.subtotal}</span>
                        <span>{formatCurrency(subtotal, currency)}</span>
                      </div>
                      {totalTax > 0 && (
                        <div className='flex justify-between text-sm text-gray-500'>
                          <span>{L.tax}</span>
                          <span>{formatCurrency(totalTax, currency)}</span>
                        </div>
                      )}
                      <div className='flex justify-between font-bold pt-1 border-t'>
                        <span>{L.total}</span>
                        <span>{formatCurrency(totalPrice, currency)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Table number */}
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                      {L.table_number} <span className='text-gray-400 font-normal'>{L.optional}</span>
                    </label>
                    <input
                      type='text'
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder='e.g. Table 5, Near window, Outside'
                      maxLength={50}
                      className='w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0'
                      style={{ '--tw-ring-color': themeColor } as React.CSSProperties}
                    />
                  </div>

                  {/* Special instructions */}
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                      {L.special_instructions} <span className='text-gray-400 font-normal'>{L.optional}</span>
                    </label>
                    <textarea
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder='Any allergies or special requests?'
                      rows={3}
                      maxLength={300}
                      className='w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 resize-none'
                      style={{ '--tw-ring-color': themeColor } as React.CSSProperties}
                    />
                  </div>

                  <p className='text-xs text-gray-500 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3'>
                    💳 {L.cashier_note}
                  </p>
                </div>
              )}
            </div>

            {/* Footer CTA */}
            <div className='px-5 py-4 border-t shrink-0'>
              {step === 'cart' ? (
                <button
                  onClick={() => { setIdempotencyKey(crypto.randomUUID()); setStep('confirm'); }}
                  disabled={items.length === 0}
                  className='w-full py-3.5 rounded-2xl font-semibold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-opacity'
                  style={{ backgroundColor: themeColor }}
                >
                  {L.continue_btn}
                  <ChevronRight className='w-4 h-4' />
                </button>
              ) : (
                <div className='flex gap-3'>
                  <button
                    onClick={() => setStep('cart')}
                    className='flex-1 py-3.5 rounded-2xl font-semibold text-sm border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors'
                  >
                    {L.back_btn}
                  </button>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={loading}
                    className='flex-1 py-3.5 rounded-2xl font-semibold text-white text-sm disabled:opacity-60 transition-opacity'
                    style={{ backgroundColor: themeColor }}
                  >
                    {loading ? L.placing : L.place_order}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
