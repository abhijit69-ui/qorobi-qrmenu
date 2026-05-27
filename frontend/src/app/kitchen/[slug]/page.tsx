import type { Metadata } from 'next';
import { KitchenDisplay } from '@/components/kitchen/kitchen-display';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = { title: 'Kitchen Display' };

export default async function KitchenPage({ params }: PageProps) {
  const { slug } = await params;
  return <KitchenDisplay slug={slug} />;
}
