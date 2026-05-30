import { notFound } from 'next/navigation';
import type { Metadata, Viewport } from 'next';
import { getPublicMenu, getPublicBranch } from '@/lib/api/public-menu';
import { DisplayClient } from './display-client';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export async function generateViewport({ params }: PageProps): Promise<Viewport> {
  const { slug } = await params;
  const branch = await getPublicBranch(slug);
  return { themeColor: branch?.theme_color ?? '#000000' };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const branch = await getPublicBranch(slug);
  if (!branch) return { title: 'Display Menu' };
  return {
    title: `${branch.name} — Display Menu`,
    robots: { index: false },
  };
}

export default async function DisplayPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { lang = 'en' } = await searchParams;

  const [branch, menu] = await Promise.all([
    getPublicBranch(slug),
    getPublicMenu(slug, lang),
  ]);

  if (!branch || !menu) notFound();

  const categories = menu.filter((cat) => cat.items.length > 0);

  return <DisplayClient branch={branch} categories={categories} />;
}
