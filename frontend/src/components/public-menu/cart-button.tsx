'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import { useCartStore } from '@/stores/cart-store';
import { formatCurrency } from '@/lib/utils';

interface CartButtonProps {
  currency: string;
  themeColor: string;
  onClick: () => void;
}

export function CartButton({ currency, themeColor, onClick }: CartButtonProps) {
  const totalItems = useCartStore((s) => s.totalItems());
  const totalPrice = useCartStore((s) => s.totalPrice());
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  return (
    <AnimatePresence>
      {mounted && totalItems > 0 && (
        <motion.div
          className='fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none'
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        >
          <button
            onClick={onClick}
            className='pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-white w-full max-w-sm'
            style={{ backgroundColor: themeColor }}
            aria-label={`View cart — ${totalItems} items`}
          >
            <span className='flex items-center justify-center w-7 h-7 rounded-full bg-white/20 shrink-0'>
              <ShoppingCart className='w-4 h-4' />
            </span>
            <span className='flex-1 text-left font-semibold text-sm'>
              View cart · {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </span>
            <span className='font-bold text-sm shrink-0'>
              {formatCurrency(totalPrice, currency)}
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
