'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, ChevronRight } from 'lucide-react';
import { useCartStore } from '@/stores/cart-store';
import { WA_LABELS } from '@/lib/constants';
import type { WhatsAppConfigPublic } from '@/types/public-menu';

interface WhatsAppCartBarProps {
  branchSlug: string;
  currency: string;
  themeColor: string;
  lang: string;
  waConfig: WhatsAppConfigPublic;
  onOpen: () => void;
}

function formatTotal(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function WhatsAppCartBar({
  branchSlug,
  currency,
  themeColor,
  lang,
  onOpen,
}: WhatsAppCartBarProps) {
  const setSlug = useCartStore((s) => s.setSlug);
  const totalItems = useCartStore((s) => s.totalItems());
  const totalPrice = useCartStore((s) => s.totalPrice());
  const [mounted, setMounted] = useState(false);

  // Initialise cart scoping for this branch (clears if slug switches)
  useEffect(() => {
    setSlug(branchSlug);
  }, [branchSlug, setSlug]);

  useEffect(() => { setMounted(true); }, []);

  const t = WA_LABELS[lang] ?? WA_LABELS['en'];

  return (
    <AnimatePresence>
      {mounted && totalItems > 0 && (
        <motion.div
          className='fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none'
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        >
          <button
            onClick={onOpen}
            className='pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-white w-full max-w-sm'
            style={{ backgroundColor: themeColor }}
            aria-label={`${t.view_order} — ${totalItems} ${t.items}`}
          >
            <span className='flex items-center justify-center w-7 h-7 rounded-full bg-white/20 shrink-0'>
              <ShoppingCart className='w-4 h-4' />
            </span>
            <span className='flex-1 text-left font-semibold text-sm'>
              {totalItems} {t.items} · {formatTotal(totalPrice, currency)}
            </span>
            <span className='flex items-center gap-0.5 font-semibold text-sm shrink-0'>
              {t.view_order}
              <ChevronRight className='w-4 h-4' />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
