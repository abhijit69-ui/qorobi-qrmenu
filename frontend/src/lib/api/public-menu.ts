import type { PublicCategory, PublicBranch } from '@/types/public-menu';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

export async function getPublicMenu(
  slug: string,
  lang: string = 'en',
): Promise<PublicCategory[] | null> {
  try {
    const res = await fetch(`${API_URL}/public/menu/${slug}?lang=${lang}`, {
      next: { revalidate: 30 },
      headers: { 'Content-Type': 'application/json' },
    });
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Silent fail — analytics never break the UI
  }
}
