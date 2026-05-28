'use client';

import { useEffect, createContext, useContext, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { trackItemView, trackScan } from '@/lib/api/public-menu';

function getOrCreate(storage: Storage, key: string): string {
  let val = storage.getItem(key);
  if (!val) {
    val = crypto.randomUUID();
    storage.setItem(key, val);
  }
  return val;
}

interface AnalyticsContextValue {
  trackView: (itemId: string) => void;
}

const AnalyticsContext = createContext<AnalyticsContextValue>({
  trackView: () => {},
});

export function useAnalytics() {
  return useContext(AnalyticsContext);
}

interface AnalyticsProviderProps {
  branchId: string;
  language: string;
  children: React.ReactNode;
}

export function AnalyticsProvider({
  branchId,
  language,
  children,
}: AnalyticsProviderProps) {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';
  const visitorId = useRef<string | null>(null);
  const sessionId = useRef<string | null>(null);
  const viewedItems = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (isPreview) return; // no analytics in preview mode

    // Visitor id persists across sessions; session id resets when the tab closes.
    const vid = getOrCreate(localStorage, 'qorobi_visitor_id');
    const sid = getOrCreate(sessionStorage, 'qorobi_session_id');
    visitorId.current = vid;
    sessionId.current = sid;

    // Fire the scan beacon — once per browsing session per branch.
    // The flag is keyed on branchId so opening a different branch in the
    // same tab still logs a scan; reloads of the same branch don't.
    const scanFlagKey = `qorobi_scanned_${branchId}`;
    if (sessionStorage.getItem(scanFlagKey)) return;
    sessionStorage.setItem(scanFlagKey, '1');

    // document.referrer is the URL of the page the user came from. For
    // a QR code scan most native QR scanners set this to empty, which is
    // the right signal — those rows aggregate as "Direct / QR" in the
    // referrer breakdown.
    const referrer =
      typeof document !== 'undefined' && document.referrer
        ? document.referrer
        : null;

    trackScan({
      branch_id: branchId,
      visitor_id: vid,
      session_id: sid,
      language,
      referrer,
    });
  }, [isPreview, branchId, language]);

  function trackView(itemId: string) {
    if (isPreview) return; // silent no-op in preview mode
    if (viewedItems.current.has(itemId)) return; // already tracked this session
    viewedItems.current.add(itemId);
    trackItemView({
      branch_id: branchId,
      item_id: itemId,
      visitor_id: visitorId.current,
      session_id: sessionId.current,
      language,
    });
  }

  return (
    <AnalyticsContext.Provider value={{ trackView }}>
      {children}
    </AnalyticsContext.Provider>
  );
}
