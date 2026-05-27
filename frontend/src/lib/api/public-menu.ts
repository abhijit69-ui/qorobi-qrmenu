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
): Promise<PublicBranch | null> {
  try {
    const res = await fetch(`${API_URL}/public/branch/${slug}`, {
      headers: HEADERS,
      next: { revalidate: 60 },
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
