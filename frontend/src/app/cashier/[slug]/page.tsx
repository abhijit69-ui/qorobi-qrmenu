import type { Metadata } from 'next';
import { CashierDisplay } from '@/components/cashier/cashier-display';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = { title: 'Cashier' };

export default async function CashierPage({ params }: PageProps) {
  const { slug } = await params;
  return <CashierDisplay slug={slug} />;
}
