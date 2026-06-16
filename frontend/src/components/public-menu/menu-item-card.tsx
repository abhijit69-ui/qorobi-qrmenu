'use client';

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Minus, Check } from 'lucide-react';
import { useAnalytics } from './analytics-provider';
import { useCartStore } from '@/stores/cart-store';
import type { PublicMenuItem } from '@/types/public-menu';
import { INAPP_LABELS } from '@/lib/constants';

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <circle cx='12' cy='12' r='10' />
      <polyline points='12 6 12 12 16 14' />
    </svg>
  );
}

interface MenuItemCardProps {
  item: PublicMenuItem;
  currency: string;
  themeColor: string;
  priority?: boolean;
  orderingEnabled?: boolean;
  lang?: string;
}

function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(price);
}

export function MenuItemCard({
  item,
  currency,
  themeColor,
  priority = false,
  orderingEnabled = false,
  lang = 'en',
}: MenuItemCardProps) {
  const L = INAPP_LABELS[lang] ?? INAPP_LABELS['en'];
  const { trackView } = useAnalytics();
  const [expanded, setExpanded] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const cartItems = useCartStore((s) => s.items);
  const quantity =
    cartItems.find((i) => i.menu_item_id === item.id)?.quantity ?? 0;

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', onKey);
    sheetRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [expanded]);

  // Lock background scroll while sheet is open (position:fixed approach works on iOS Safari too)
  useEffect(() => {
    if (!expanded) return;
    const scrollY = window.scrollY;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      window.scrollTo(0, scrollY);
    };
  }, [expanded]);

  function handleTap() {
    if (!item.is_available) return;
    if (navigator.vibrate) navigator.vibrate(10);
    setExpanded(true);
    trackView(item.id);
  }

  const effectivePrice =
    item.deal_active && item.deal_price != null ? item.deal_price : item.price;

  function handleAdd(e: React.MouseEvent) {
    e.stopPropagation();
    if (navigator.vibrate) navigator.vibrate(10);
    addItem({
      menu_item_id: item.id,
      name: item.name,
      price: effectivePrice,
      tax_percent: item.tax_percent,
      image_url: item.image_url,
      special_instructions: null,
    });
    // Brief checkmark flash — no toast, stays quiet on mobile
    setFlashing(true);
    setTimeout(() => setFlashing(false), 600);
  }

  return (
    <>
      <div
        className={`flex gap-3 p-4 rounded-2xl bg-white shadow-sm border border-gray-100 transition-opacity ${
          !item.is_available
            ? 'opacity-60 pointer-events-none'
            : 'active:scale-[0.99] cursor-pointer'
        }`}
        onClick={handleTap}
      >
        {/* Image — self-start prevents flex from stretching this container taller
            than its aspect ratio when the text column has more content. */}
        <div className='relative self-start shrink-0 w-20 aspect-4/3 rounded-xl overflow-hidden bg-gray-100'>
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              sizes='80px'
              className='object-cover'
              loading={priority ? 'eager' : 'lazy'}
              priority={priority}
            />
          ) : (
            <div className='w-full h-full flex items-center justify-center text-2xl'>
              🍽️
            </div>
          )}
          {!item.is_available && (
            <div className='absolute inset-0 bg-black/50 flex items-center justify-center'>
              <span className='text-white text-xs font-bold px-2 py-0.5 rounded-full bg-red-500'>
                {L.sold_out}
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className='flex-1 min-w-0 flex flex-col justify-between'>
          <div>
            <p className='font-semibold text-sm text-gray-900 line-clamp-1'>
              {item.name}
            </p>
            {item.description && (
              <p className='text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed'>
                {item.description}
              </p>
            )}
            {item.tags && item.tags.length > 0 && (
              <div className='flex gap-1 mt-1.5 flex-wrap'>
                {item.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className='text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600'
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className='flex items-center justify-between mt-2'>
            <div>
              <span className='font-bold text-sm' style={{ color: themeColor }}>
                {formatPrice(effectivePrice, currency)}
              </span>
              {item.tax_percent > 0 && (
                <span className='block text-xs text-gray-400'>
                  +
                  {formatPrice((effectivePrice * item.tax_percent) / 100, currency)}{' '}
                  {L.tax}
                </span>
              )}
              {item.prep_time_min && (
                <span className='flex items-center gap-1 text-xs text-gray-400 mt-0.5'>
                  <ClockIcon className='w-3 h-3' />
                  {item.prep_time_min} min
                </span>
              )}
            </div>

            {orderingEnabled &&
              item.is_available &&
              (quantity === 0 ? (
                <motion.button
                  onClick={handleAdd}
                  className='w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm'
                  style={{ backgroundColor: flashing ? '#22c55e' : themeColor }}
                  animate={{ scale: flashing ? [1, 1.2, 1] : 1 }}
                  transition={{ duration: 0.25 }}
                  aria-label={`Add ${item.name} to cart`}
                >
                  {flashing ? (
                    <Check className='w-4 h-4' />
                  ) : (
                    <Plus className='w-4 h-4' />
                  )}
                </motion.button>
              ) : (
                <div
                  className='flex items-center gap-2'
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateQuantity(item.id, quantity - 1);
                    }}
                    className='w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50'
                    aria-label='Decrease'
                  >
                    <Minus className='w-3.5 h-3.5 text-gray-600' />
                  </button>
                  <span
                    className='w-6 text-center font-bold text-sm'
                    style={{ color: themeColor }}
                  >
                    {quantity}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateQuantity(item.id, quantity + 1);
                    }}
                    className='w-7 h-7 rounded-full flex items-center justify-center text-white active:scale-95'
                    style={{ backgroundColor: themeColor }}
                    aria-label='Increase'
                  >
                    <Plus className='w-3.5 h-3.5' />
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Item detail bottom sheet */}
      <AnimatePresence>
        {expanded && (
          /*
            Single full-viewport overlay holds BOTH the dark scrim and the sheet.
            This is the fix for the intermittent bottom crack: previously the
            backdrop and sheet were independent `fixed` layers, so when the mobile
            toolbar was mid-transition at open time they could resolve to slightly
            different viewport bottoms and expose a live strip of the menu (visible
            AND scrollable). Now everything sits inside one `fixed inset-0` box that
            is itself the dark scrim, and the sheet's white floor (below) bleeds
            past the fold — so no layer ordering can ever reveal the page behind.
          */
          <motion.div
            className='fixed inset-0 z-50 bg-black/40'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setExpanded(false)}
          >
            <motion.div
              ref={sheetRef}
              role='dialog'
              aria-modal='true'
              aria-label={item.name}
              tabIndex={-1}
              className='absolute inset-x-0 bottom-0 mx-auto w-full max-w-lg outline-none'
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{
                y: '100%',
                transition: {
                  type: 'tween',
                  ease: [0.4, 0, 1, 1],
                  duration: 0.22,
                },
              }}
              transition={{
                y: { type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.35 },
              }}
              drag='y'
              dragConstraints={{ top: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100 || info.velocity.y > 500)
                  setExpanded(false);
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/*
                `relative` (not overflow-hidden) so the floor div below can bleed
                past the sheet's bottom edge. Top corners are clipped by the header
                / handle blocks themselves, so the outer box needs no clipping.
              */}
              <div
                className='relative bg-white rounded-t-3xl flex flex-col'
                style={{ maxHeight: '85dvh' }}
              >
                {/* Header — outside scroll container so drag is uncontested */}
                {item.image_url ? (
                  <div className='relative w-full h-64 rounded-t-3xl overflow-hidden bg-gray-100 shrink-0'>
                    <Image
                      src={item.image_url}
                      alt={item.name}
                      fill
                      sizes='512px'
                      className='object-cover'
                      priority
                    />
                    <div className='absolute inset-x-0 top-0 h-12 bg-linear-to-b from-black/30 to-transparent' />
                    <div className='absolute inset-x-0 top-0 flex justify-center pt-3'>
                      <div className='w-10 h-1 rounded-full bg-white/70' />
                    </div>
                  </div>
                ) : (
                  <div className='flex justify-center pt-3 pb-2 shrink-0'>
                    <div className='w-10 h-1 rounded-full bg-gray-300' />
                  </div>
                )}

                {/* Scrollable body */}
                <div className='overflow-y-auto'>
                  <div className='px-5 pt-4 pb-4 space-y-3'>
                    <div className='flex items-start justify-between gap-3'>
                      <h2 className='text-xl font-bold text-gray-900'>
                        {item.name}
                      </h2>
                      <div className='text-right shrink-0'>
                        <span
                          className='text-xl font-bold'
                          style={{ color: themeColor }}
                        >
                          {formatPrice(effectivePrice, currency)}
                        </span>
                        {item.tax_percent > 0 && (
                          <p className='text-xs text-gray-400'>
                            +
                            {formatPrice(
                              (effectivePrice * item.tax_percent) / 100,
                              currency,
                            )}{' '}
                            {L.tax} ({item.tax_percent}%)
                          </p>
                        )}
                      </div>
                    </div>

                    {item.description && (
                      <p className='text-sm text-gray-600 leading-relaxed'>
                        {item.description}
                      </p>
                    )}

                    <div className='flex flex-wrap gap-2'>
                      {item.prep_time_min && (
                        <span className='flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full'>
                          <ClockIcon className='w-3 h-3' />
                          {item.prep_time_min} min prep
                        </span>
                      )}
                      {item.tags?.map((tag) => (
                        <span
                          key={tag}
                          className='text-xs px-3 py-1 rounded-full bg-gray-100 text-gray-600'
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {orderingEnabled && item.is_available && (
                      <div className='pt-2'>
                        {quantity === 0 ? (
                          <button
                            onClick={(e) => {
                              handleAdd(e);
                              setTimeout(() => setExpanded(false), 300);
                            }}
                            className='w-full py-3.5 rounded-2xl font-semibold text-white text-sm transition-colors'
                            style={{
                              backgroundColor: flashing
                                ? '#22c55e'
                                : themeColor,
                            }}
                          >
                            {flashing ? `✓ ${L.added}` : L.add_to_order}
                          </button>
                        ) : (
                          <div className='flex items-center justify-between bg-gray-50 rounded-2xl px-4 py-3'>
                            <button
                              onClick={() =>
                                updateQuantity(item.id, quantity - 1)
                              }
                              className='w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center bg-white'
                            >
                              <Minus className='w-4 h-4 text-gray-600' />
                            </button>
                            <span
                              className='font-bold text-lg'
                              style={{ color: themeColor }}
                            >
                              {quantity} in order
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.id, quantity + 1)
                              }
                              className='w-9 h-9 rounded-full flex items-center justify-center text-white'
                              style={{ backgroundColor: themeColor }}
                            >
                              <Plus className='w-4 h-4' />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Safe-area padding — real space inside the sheet, no negative margins */}
                <div
                  className='shrink-0 bg-white'
                  style={{
                    paddingBottom:
                      'calc(env(safe-area-inset-bottom, 0px) + 8px)',
                  }}
                />

                {/*
                  White floor — absolutely positioned, starts at the sheet's
                  bottom edge and extends 240px below it. Because the wrapper is
                  `relative` (not clipped), this physically paints white past the
                  viewport floor. Any sub-pixel rounding in translateY now reveals
                  WHITE, never the menu behind. It's inside the dragged element, so
                  it tracks the sheet 1:1 during swipe and spring overshoot.
                */}
                <div
                  aria-hidden
                  className='absolute inset-x-0 top-full bg-white'
                  style={{ height: 240 }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
