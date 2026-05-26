'use client';

import { useCallback, useState } from 'react';
import { PageHeader } from '@/components/dashboard/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Crown,
  ExternalLink,
  Loader2,
  Zap,
  Check,
} from 'lucide-react';
import { useBilling, useCreateCheckout, useChangePlan } from '@/lib/api/billing';
import { useCurrentBusiness } from '@/hooks/use-businesses';
import { useCurrentPlan } from '@/hooks/use-feature';
import { SUBSCRIPTION_PLANS } from '@/lib/constants';
import { openCheckout } from '@/lib/paddle';
import { toast } from 'sonner';

type PlanKey = keyof typeof SUBSCRIPTION_PLANS;

const STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  active: { label: 'Active', variant: 'default' },
  trialing: { label: 'Trial', variant: 'secondary' },
  past_due: { label: 'Past Due', variant: 'destructive' },
  paused: { label: 'Paused', variant: 'outline' },
  canceled: { label: 'Canceled', variant: 'destructive' },
  incomplete: { label: 'No Plan', variant: 'outline' },
};

const PLAN_DETAILS: Record<PlanKey, { features: string[]; icon: typeof Crown }> = {
  starter: {
    icon: Zap,
    features: ['1 branch', '75 menu items', '3 languages', 'QR generation', 'Basic analytics'],
  },
  growth: {
    icon: Crown,
    features: ['3 branches', 'Unlimited items', '6 languages', 'QR generation', 'Ordering system', 'Kitchen dashboard', 'Advanced analytics'],
  },
  pro: {
    icon: Crown,
    features: ['10 branches', 'Unlimited items', '6 languages', 'QR generation', 'White-label', 'Custom domains', 'RBAC', 'Advanced analytics', 'Priority support'],
  },
};

export default function BillingPage() {
  const { data: billing, isLoading } = useBilling();
  const business = useCurrentBusiness();
  const currentPlan = useCurrentPlan();
  const checkout = useCreateCheckout();
  const changePlan = useChangePlan();
  const [pendingPlan, setPendingPlan] = useState<PlanKey | null>(null);

  const handleUpgrade = useCallback(
    async (key: PlanKey) => {
      setPendingPlan(key);
      try {
        const result = await checkout.mutateAsync(getPriceId(key));
        if (result?.transaction_id) {
          await openCheckout(result.transaction_id);
        }
      } finally {
        setPendingPlan(null);
      }
    },
    [checkout],
  );

  const handleChangePlan = useCallback(
    async (key: PlanKey) => {
      setPendingPlan(key);
      try {
        await changePlan.mutateAsync(getPriceId(key));
      } finally {
        setPendingPlan(null);
      }
    },
    [changePlan],
  );

  if (isLoading) {
    return (
      <div className='flex flex-col h-full'>
        <PageHeader title='Billing' description='Manage your subscription' />
        <div className='flex-1 p-4 space-y-4'>
          <Skeleton className='h-40 w-full' />
          <div className='grid gap-4 md:grid-cols-3'>
            <Skeleton className='h-64' />
            <Skeleton className='h-64' />
            <Skeleton className='h-64' />
          </div>
        </div>
      </div>
    );
  }

  const status = billing?.subscription_status ?? 'incomplete';
  const statusInfo = STATUS_LABELS[status] ?? STATUS_LABELS.incomplete;
  const canCheckout = status === 'incomplete' || status === 'canceled' || status === 'paused';

  return (
    <div className='flex flex-col h-full'>
      <PageHeader title='Billing' description='Manage your subscription and plan' />

      <div className='flex-1 p-4 space-y-6 overflow-y-auto'>
        {/* Current Plan Card */}
        <Card>
          <CardContent className='p-6'>
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
              <div className='space-y-1'>
                <div className='flex items-center gap-2'>
                  <Crown className='w-5 h-5 text-primary' />
                  <h2 className='text-lg font-semibold'>
                    {currentPlan ? SUBSCRIPTION_PLANS[currentPlan].name + ' Plan' : 'No Active Plan'}
                  </h2>
                  <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                </div>
                {currentPlan && (
                  <p className='text-sm text-muted-foreground'>
                    ${SUBSCRIPTION_PLANS[currentPlan].price}.00
                    <span className='text-xs'>
                      /{billing?.billing_cycle === 'annual' ? 'year' : 'month'}
                    </span>
                  </p>
                )}
                {billing?.cancel_at_period_end && billing.current_period_end && (
                  <p className='text-sm text-destructive'>
                    Cancels on {new Date(billing.current_period_end).toLocaleDateString()}
                  </p>
                )}
                {billing?.subscription_status === 'trialing' && billing.trial_ends_at && (
                  <p className='text-sm text-muted-foreground'>
                    Trial ends {new Date(billing.trial_ends_at).toLocaleDateString()}
                  </p>
                )}
                {billing?.current_period_end && !billing.cancel_at_period_end && status === 'active' && (
                  <p className='text-sm text-muted-foreground'>
                    Next billing: {new Date(billing.current_period_end).toLocaleDateString()}
                  </p>
                )}
              </div>

              {billing?.customer_portal_url && (
                <Button variant='outline' size='sm' asChild>
                  <a href={billing.customer_portal_url} target='_blank' rel='noopener noreferrer'>
                    Manage Subscription
                    <ExternalLink className='w-3.5 h-3.5 ml-1.5' />
                  </a>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Plan Cards */}
        <div>
          <h3 className='text-sm font-semibold mb-3'>
            {canCheckout ? 'Choose a Plan' : 'Available Plans'}
          </h3>
          <div className='grid gap-4 md:grid-cols-3'>
            {(Object.entries(SUBSCRIPTION_PLANS) as [PlanKey, typeof SUBSCRIPTION_PLANS[PlanKey]][]).map(
              ([key, plan]) => {
                const details = PLAN_DETAILS[key];
                const isCurrent = currentPlan === key;
                const isUpgrade = !currentPlan || planRank(key) > planRank(currentPlan);

                return (
                  <Card
                    key={key}
                    className={`flex flex-col ${isCurrent ? 'border-primary ring-1 ring-primary/20' : ''}`}
                  >
                    <CardHeader className='pb-3'>
                      <div className='flex items-center justify-between'>
                        <CardTitle className='text-base'>{plan.name}</CardTitle>
                        {isCurrent && (
                          <Badge variant='secondary' className='text-xs'>
                            Current
                          </Badge>
                        )}
                      </div>
                      <p className='text-2xl font-bold'>
                        ${plan.price}
                        <span className='text-sm font-normal text-muted-foreground'>/mo</span>
                      </p>
                    </CardHeader>
                    <CardContent className='flex flex-col flex-1'>
                      <ul className='space-y-2 flex-1'>
                        {details.features.map((f) => (
                          <li key={f} className='flex items-center gap-2 text-sm text-muted-foreground'>
                            <Check className='w-3.5 h-3.5 text-primary shrink-0' />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <div className='mt-4'>
                        {canCheckout && !isCurrent && (
                          <Button
                            className='w-full'
                            variant={isUpgrade ? 'default' : 'outline'}
                            size='sm'
                            disabled={pendingPlan !== null}
                            onClick={() => handleUpgrade(key)}
                          >
                            {pendingPlan === key && <Loader2 className='w-3.5 h-3.5 mr-1.5 animate-spin' />}
                            {isUpgrade ? 'Subscribe' : 'Select'}
                          </Button>
                        )}
                        {!canCheckout && !isCurrent && (
                          <Button
                            className='w-full'
                            variant={isUpgrade ? 'default' : 'outline'}
                            size='sm'
                            disabled={pendingPlan !== null}
                            onClick={() => handleChangePlan(key)}
                          >
                            {pendingPlan === key && <Loader2 className='w-3.5 h-3.5 mr-1.5 animate-spin' />}
                            {isUpgrade ? 'Upgrade' : 'Downgrade'}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              },
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function planRank(plan: PlanKey): number {
  const ranks: Record<PlanKey, number> = { starter: 1, growth: 2, pro: 3 };
  return ranks[plan] ?? 0;
}

/**
 * Map plan key to env-configured Paddle price ID (monthly).
 * In production these come from env vars; for now use placeholders
 * that the Paddle.js overlay will resolve.
 */
function getPriceId(plan: PlanKey): string {
  const map: Record<PlanKey, string> = {
    starter: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_MONTHLY ?? 'pri_starter_monthly',
    growth: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_MONTHLY ?? 'pri_growth_monthly',
    pro: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY ?? 'pri_pro_monthly',
  };
  return map[plan];
}
