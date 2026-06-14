'use client';

import { useEffect, useState } from 'react';
import { useCartStore } from '@/stores/cart-store';
import { CartButton } from './cart-button';
import { CartSheet } from './cart-sheet';

interface CartControlsProps {
  branchId: string;
  branchSlug: string;
  currency: string;
  themeColor: string;
  lang?: string;
  initialTableNumber?: string;
}

export function CartControls({ branchId, branchSlug, currency, themeColor, lang, initialTableNumber }: CartControlsProps) {
  const [open, setOpen] = useState(false);
  const setSlug = useCartStore((s) => s.setSlug);

  // Initialize cart for this branch (clears if switching branches)
  useEffect(() => {
    setSlug(branchSlug);
  }, [branchSlug, setSlug]);

  return (
    <>
      <CartButton currency={currency} themeColor={themeColor} lang={lang} onClick={() => setOpen(true)} />
      <CartSheet
        open={open}
        onClose={() => setOpen(false)}
        branchId={branchId}
        branchSlug={branchSlug}
        currency={currency}
        themeColor={themeColor}
        lang={lang}
        initialTableNumber={initialTableNumber}
      />
    </>
  );
}
