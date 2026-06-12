'use client';

import { useState } from 'react';
import { WhatsAppCartBar } from './whatsapp-cart-bar';
import { WhatsAppOrderSheet } from './whatsapp-order-sheet';
import type { WhatsAppConfigPublic } from '@/types/public-menu';

interface WhatsAppCartControlsProps {
  branchSlug: string;
  currency: string;
  themeColor: string;
  lang: string;
  timezone: string;
  waConfig: WhatsAppConfigPublic;
  /** True when in-app ordering is also enabled on this branch (Growth/Pro dual-mode). */
  inAppAlsoEnabled: boolean;
  /** Called when the user taps "Place order in-app" from the dual-mode sheet. */
  onOpenInApp?: () => void;
}

export function WhatsAppCartControls({
  branchSlug,
  currency,
  themeColor,
  lang,
  timezone,
  waConfig,
  inAppAlsoEnabled,
  onOpenInApp,
}: WhatsAppCartControlsProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <WhatsAppCartBar
        branchSlug={branchSlug}
        currency={currency}
        themeColor={themeColor}
        lang={lang}
        waConfig={waConfig}
        onOpen={() => setOpen(true)}
      />
      <WhatsAppOrderSheet
        open={open}
        onClose={() => setOpen(false)}
        currency={currency}
        themeColor={themeColor}
        lang={lang}
        timezone={timezone}
        waConfig={waConfig}
        inAppAlsoEnabled={inAppAlsoEnabled}
        onOpenInApp={onOpenInApp ?? (() => {})}
      />
    </>
  );
}
