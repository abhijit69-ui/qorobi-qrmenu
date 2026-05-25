'use client';

import { useEffect, createContext, useContext, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { trackItemView } from '@/lib/api/public-menu';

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
    if (isPreview) return; // skip ID generation entirely in preview
    visitorId.current = getOrCreate(localStorage, 'qorobi_visitor_id');
    sessionId.current = getOrCreate(sessionStorage, 'qorobi_session_id');
  }, [isPreview]);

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
