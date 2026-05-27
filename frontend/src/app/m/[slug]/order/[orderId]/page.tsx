import { notFound } from 'next/navigation';
import { getOrderStatus } from '@/lib/api/orders';
import { OrderTracker } from '@/components/public-menu/order-tracker';

interface PageProps {
  params: Promise<{ slug: string; orderId: string }>;
}

export default async function OrderTrackingPage({ params }: PageProps) {
  const { slug, orderId } = await params;

  const order = await getOrderStatus(orderId).catch(() => null);
  if (!order) notFound();

  return <OrderTracker order={order} branchSlug={slug} />;
}
