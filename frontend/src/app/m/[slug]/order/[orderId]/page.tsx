import { notFound } from 'next/navigation';
import { getOrderStatus } from '@/lib/api/orders';
import { getPublicBranch } from '@/lib/api/public-menu';
import { OrderTracker } from '@/components/public-menu/order-tracker';

interface PageProps {
  params: Promise<{ slug: string; orderId: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export default async function OrderTrackingPage({ params, searchParams }: PageProps) {
  const { slug, orderId } = await params;
  const { lang = 'en' } = await searchParams;

  const [order, branch] = await Promise.all([
    getOrderStatus(orderId).catch(() => null),
    getPublicBranch(slug).catch(() => null),
  ]);
  if (!order) notFound();

  const currency = branch?.currency ?? 'USD';
  const branchName = branch?.name as string | undefined;

  return <OrderTracker order={order} branchSlug={slug} currency={currency} lang={lang} branchName={branchName} />;
}
