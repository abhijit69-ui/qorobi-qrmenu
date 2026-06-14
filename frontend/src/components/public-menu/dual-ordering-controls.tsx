'use client';

import { useEffect, useState } from 'react';
import { useCartStore } from '@/stores/cart-store';
import { CartSheet } from './cart-sheet';
import { WhatsAppCartBar } from './whatsapp-cart-bar';
import { WhatsAppOrderSheet } from './whatsapp-order-sheet';
import type { WhatsAppConfigPublic } from '@/types/public-menu';

interface DualOrderingControlsProps {
  branchId: string;
  branchSlug: string;
  currency: string;
  themeColor: string;
  lang: string;
  timezone: string;
  waConfig: WhatsAppConfigPublic;
  initialTableNumber?: string;
}

/**
 * Mounts when a Growth/Pro branch has both in-app ordering AND WhatsApp ordering
 * enabled. Owns open state for both sheets so the WA sheet's "Place order in-app"
 * secondary CTA can open the in-app CartSheet without prop-drilling across
 * two separate server-component children.
 */
export function DualOrderingControls({
  branchId,
  branchSlug,
  currency,
  themeColor,
  lang,
  timezone,
  waConfig,
  initialTableNumber = '',
}: DualOrderingControlsProps) {
  const setSlug = useCartStore((s) => s.setSlug);
  const [inAppOpen, setInAppOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [prefillTable, setPrefillTable] = useState('');
  const [prefillNote, setPrefillNote] = useState('');

  // Single slug init point for dual-mode — both sheets share the same cart
  useEffect(() => { setSlug(branchSlug); }, [branchSlug, setSlug]);

  return (
    <>
      {/* WA bar takes priority as the primary bottom action on dual-mode branches */}
      <WhatsAppCartBar
        branchSlug={branchSlug}
        currency={currency}
        themeColor={themeColor}
        lang={lang}
        waConfig={waConfig}
        onOpen={() => setWaOpen(true)}
      />
      <WhatsAppOrderSheet
        open={waOpen}
        onClose={() => setWaOpen(false)}
        currency={currency}
        themeColor={themeColor}
        lang={lang}
        timezone={timezone}
        waConfig={waConfig}
        inAppAlsoEnabled={true}
        onOpenInApp={(prefill) => {
          setPrefillTable(prefill?.tableOrName ?? '');
          setPrefillNote(prefill?.note ?? '');
          setWaOpen(false);
          setInAppOpen(true);
        }}
      />

      {/*
        In dual mode the WhatsApp bar is the sole floating bottom action — it and the
        in-app CartButton both render at `fixed bottom-6 z-40`, so rendering both stacks
        them on top of each other. The in-app flow stays reachable via the WA sheet's
        "Place order in-app" secondary CTA (onOpenInApp), which opens the CartSheet below.
      */}
      <CartSheet
        open={inAppOpen}
        onClose={() => setInAppOpen(false)}
        branchId={branchId}
        branchSlug={branchSlug}
        currency={currency}
        themeColor={themeColor}
        lang={lang}
        initialTableNumber={prefillTable || initialTableNumber}
        initialSpecialInstructions={prefillNote}
      />
    </>
  );
}
