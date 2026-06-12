'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { WA_LABELS } from '@/lib/constants';

interface WhatsAppInfoBannerProps {
  branchSlug: string;
  themeColor: string;
  lang: string;
}

// Shown on any branch with WhatsApp ordering enabled (Starter, or Growth/Pro dual-mode).
// Tells diners the menu is orderable via WhatsApp. Dismissible, remembered per session.
export function WhatsAppInfoBanner({ branchSlug, themeColor, lang }: WhatsAppInfoBannerProps) {
  const storageKey = `wa-banner-dismissed:${branchSlug}`;
  // Start hidden to avoid a flash before we can read sessionStorage on the client.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(storageKey) !== '1') setVisible(true);
  }, [storageKey]);

  if (!visible) return null;

  const t = WA_LABELS[lang] ?? WA_LABELS['en'];
  const isRtl = lang === 'ar';

  function dismiss() {
    sessionStorage.setItem(storageKey, '1');
    setVisible(false);
  }

  return (
    <div
      dir={isRtl ? 'rtl' : undefined}
      className='flex items-center gap-3 rounded-2xl px-4 py-3 border'
      style={{
        // Soft theme-color tint via low-alpha background + matching border.
        backgroundColor: `${themeColor}14`,
        borderColor: `${themeColor}33`,
      }}
      role='status'
    >
      <span
        className='flex items-center justify-center w-8 h-8 rounded-full shrink-0 text-white'
        style={{ backgroundColor: '#25D366' }}
      >
        <MessageCircle className='w-4 h-4' />
      </span>
      <p className='flex-1 text-sm font-medium leading-snug' style={{ color: themeColor }}>
        {t.wa_banner}
      </p>
      <button
        onClick={dismiss}
        aria-label='Dismiss'
        className='shrink-0 p-1 rounded-full hover:bg-black/5 transition-colors'
        style={{ color: themeColor }}
      >
        <X className='w-4 h-4' />
      </button>
    </div>
  );
}
