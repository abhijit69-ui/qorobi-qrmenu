import type { PublicCategory, PublicBranch } from '@/types/public-menu';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;
const HEADERS = { 'ngrok-skip-browser-warning': 'true' };

export async function getPublicMenu(
  slug: string,
  lang: string = 'en',
  preview: boolean = false,
): Promise<PublicCategory[] | null> {
  try {
    const params = new URLSearchParams({ lang });
    if (preview) params.set('preview', '1');

    const res = await fetch(
      `${API_URL}/public/menu/${slug}?${params.toString()}`,
      { headers: HEADERS, next: { revalidate: preview ? 0 : 30 } },
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function getPublicBranch(
  slug: string,
  preview: boolean = false,
): Promise<PublicBranch | null> {
  try {
    const res = await fetch(`${API_URL}/public/branch/${slug}`, {
      headers: HEADERS,
      next: { revalidate: preview ? 0 : 60 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function trackItemView(payload: {
  branch_id: string;
  item_id: string;
  visitor_id: string | null;
  session_id: string | null;
  language: string;
}): Promise<void> {
  try {
    await fetch(`${API_URL}/public/analytics/item-view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...HEADERS },
      body: JSON.stringify(payload),
    });
  } catch {
    // Silent fail — analytics never break the UI
  }
}

/**
 * Fire-and-forget scan beacon.
 *
 * Called by AnalyticsProvider once per browsing session per branch
 * (gated by sessionStorage). Sends visitor_id / session_id from the
 * client; IP and User-Agent are read from the request itself by the
 * backend. Use `keepalive: true` so the request still goes out if the
 * user navigates away or closes the tab right after triggering it.
 */
export async function trackScan(payload: {
  branch_id: string;
  visitor_id: string | null;
  session_id: string | null;
  language: string;
  referrer: string | null;
}): Promise<void> {
  try {
    await fetch(`${API_URL}/public/analytics/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...HEADERS },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Silent fail — analytics never break the UI
  }
}
