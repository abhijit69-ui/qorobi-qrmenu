import { notFound } from 'next/navigation';
import { getOrderStatus } from '@/lib/api/orders';
import { getPublicBranch } from '@/lib/api/public-menu';
import { OrderTracker } from '@/components/public-menu/order-tracker';

interface PageProps {
  params: Promise<{ slug: string; orderId: string }>;
}

export default async function OrderTrackingPage({ params }: PageProps) {
  const { slug, orderId } = await params;

  const [order, branch] = await Promise.all([
    getOrderStatus(orderId).catch(() => null),
    getPublicBranch(slug).catch(() => null),
  ]);
  if (!order) notFound();

  const currency = branch?.currency ?? 'USD';

  return <OrderTracker order={order} branchSlug={slug} currency={currency} />;
}
