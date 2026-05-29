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

    // Fire the scan beacon — at most once per branch per 30 minutes per visitor.
    // Using localStorage (not sessionStorage) + a timestamp window so:
    //   • reloads, language switches, soft navigations don't re-fire
    //   • closing & reopening the tab within the window doesn't re-fire
    //   • the same person scanning the QR for a fresh visit later in the day
    //     (after the window) IS counted as a new scan
    // The backend also enforces this same window via Redis SET NX as the
    // authoritative dedup; this client check just avoids sending wasted POSTs.
    const SCAN_DEDUP_WINDOW_MS = 30 * 60 * 1000;
    const scanFlagKey = `qorobi_scanned_${branchId}`;
    const lastScanAt = Number(localStorage.getItem(scanFlagKey) ?? 0);
    const now = Date.now();
    if (lastScanAt && now - lastScanAt < SCAN_DEDUP_WINDOW_MS) return;
    localStorage.setItem(scanFlagKey, String(now));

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
  }, [isPreview, branchId]); // language intentionally excluded — scan fires once on mount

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
