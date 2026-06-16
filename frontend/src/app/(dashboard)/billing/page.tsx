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
  Info,
  Mail,
} from 'lucide-react';
import { useBilling, useCreateCheckout, useChangePlan } from '@/lib/api/billing';
import { useCurrentPlan } from '@/hooks/use-feature';
import { SUBSCRIPTION_PLANS } from '@/lib/constants';
import { openCheckout } from '@/lib/paddle';

type PlanKey = keyof typeof SUBSCRIPTION_PLANS;
type BillingCycle = 'monthly' | 'annual';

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
    features: ['1 branch', '75 menu items', '3 languages', 'QR code generation', 'WhatsApp ordering', 'Analytics (7-day)'],
  },
  growth: {
    icon: Crown,
    features: ['3 branches', 'Unlimited menu items', '6 languages', 'QR code generation', 'WhatsApp ordering', 'In-app ordering & kitchen display', 'Advanced analytics'],
  },
  pro: {
    icon: Crown,
    features: ['10 branches', 'Unlimited menu items', '6 languages', 'QR code generation', 'WhatsApp ordering', 'In-app ordering & kitchen display', 'Advanced analytics', 'White-label branding', 'Custom domains', 'Priority support'],
  },
};

export default function BillingPage() {
  const { data: billing, isLoading } = useBilling();
  const currentPlan = useCurrentPlan();
  const checkout = useCreateCheckout();
  const changePlan = useChangePlan();
  const [pendingPlan, setPendingPlan] = useState<PlanKey | null>(null);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');

  const handleUpgrade = useCallback(
    async (key: PlanKey) => {
      setPendingPlan(key);
      try {
        const result = await checkout.mutateAsync(getPriceId(key, cycle));
        if (result?.transaction_id) {
          await openCheckout(result.transaction_id);
        }
      } finally {
        setPendingPlan(null);
      }
    },
    [checkout, cycle],
  );

  const handleChangePlan = useCallback(
    async (key: PlanKey) => {
      setPendingPlan(key);
      try {
        await changePlan.mutateAsync(getPriceId(key, cycle));
      } finally {
        setPendingPlan(null);
      }
    },
    [changePlan, cycle],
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
  const isTrialing = status === 'trialing';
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
                    ${billing?.billing_cycle === 'annual'
                      ? SUBSCRIPTION_PLANS[currentPlan].annualPrice
                      : SUBSCRIPTION_PLANS[currentPlan].price}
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
          <div className='flex items-center justify-between mb-3 flex-wrap gap-2'>
            <h3 className='text-sm font-semibold'>
              {canCheckout ? 'Choose a Plan' : 'Available Plans'}
            </h3>

            {/* Billing cycle toggle */}
            <div className='flex items-center gap-1 rounded-lg border p-1 bg-muted/40'>
              <button
                onClick={() => setCycle('monthly')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  cycle === 'monthly'
                    ? 'bg-background shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setCycle('annual')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  cycle === 'annual'
                    ? 'bg-background shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Annual
                <span className='text-[10px] font-semibold text-emerald-600 dark:text-emerald-400'>
                  2 months free
                </span>
              </button>
            </div>
          </div>

          <div className='grid gap-4 md:grid-cols-3'>
            {(Object.entries(SUBSCRIPTION_PLANS) as [PlanKey, typeof SUBSCRIPTION_PLANS[PlanKey]][]).map(
              ([key, plan]) => {
                const details = PLAN_DETAILS[key];
                const isCurrent = currentPlan === key;
                const isUpgrade = !currentPlan || planRank(key) > planRank(currentPlan);
                const displayPrice = cycle === 'annual'
                  ? (plan.annualPrice / 12).toFixed(2)
                  : plan.price.toFixed(2);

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
                      <div className='space-y-0.5'>
                        <p className='text-2xl font-bold'>
                          ${displayPrice}
                          <span className='text-sm font-normal text-muted-foreground'>/mo</span>
                        </p>
                        {cycle === 'annual' && (
                          <p className='text-xs text-muted-foreground'>
                            <span className='line-through'>${plan.price}/mo</span>
                            {' · '}
                            <span className='text-emerald-600 dark:text-emerald-400 font-medium'>
                              ${plan.annualPrice}/yr
                            </span>
                          </p>
                        )}
                      </div>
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
                        {isTrialing && !isCurrent && (
                          <Button
                            className='w-full'
                            variant={isUpgrade ? 'default' : 'outline'}
                            size='sm'
                            asChild
                          >
                            <a href={billing?.customer_portal_url ?? '#'} target='_blank' rel='noopener noreferrer'>
                              {isUpgrade ? 'Upgrade' : 'Downgrade'}
                              <ExternalLink className='w-3 h-3 ml-1.5' />
                            </a>
                          </Button>
                        )}
                        {!canCheckout && !isTrialing && !isCurrent && (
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
        {/* Billing info & support */}
        <div className='rounded-xl border bg-muted/30 p-4 space-y-4 text-sm'>
          <div className='flex items-start gap-2.5'>
            <Info className='w-4 h-4 text-muted-foreground shrink-0 mt-0.5' />
            <div className='space-y-1.5 text-muted-foreground'>
              <p>
                <span className='font-medium text-foreground'>Cancellation</span>
                {' '}— Your plan stays active until the end of the current billing period. No partial refunds are issued for unused time.
              </p>
              <p>
                <span className='font-medium text-foreground'>Refunds</span>
                {' '}— First-time purchases are eligible for a refund within 7 days. Renewals and upgrades are non-refundable.{' '}
                <a
                  href='https://qorobi-landing.vercel.app/refund'
                  target='_blank'
                  rel='noopener noreferrer'
                  className='underline underline-offset-2 hover:text-foreground transition-colors'
                >
                  Refund Policy
                </a>
              </p>
              <p>
                <span className='font-medium text-foreground'>Payments</span>
                {' '}— All payments are processed securely by{' '}
                <a
                  href='https://paddle.com'
                  target='_blank'
                  rel='noopener noreferrer'
                  className='underline underline-offset-2 hover:text-foreground transition-colors'
                >
                  Paddle
                </a>
                , our Merchant of Record.
              </p>
            </div>
          </div>

          <div className='border-t pt-3 flex flex-col sm:flex-row gap-2 sm:gap-4'>
            <a
              href='mailto:support.qorobi@gmail.com'
              className='flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors'
            >
              <Mail className='w-3.5 h-3.5 shrink-0' />
              <span>support.qorobi@gmail.com</span>
            </a>
            <a
              href='https://paddle.net'
              target='_blank'
              rel='noopener noreferrer'
              className='flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors'
            >
              <ExternalLink className='w-3.5 h-3.5 shrink-0' />
              <span>Paddle Buyer Support (paddle.net)</span>
            </a>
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

function getPriceId(plan: PlanKey, cycle: BillingCycle): string {
  const map: Record<PlanKey, Record<BillingCycle, string>> = {
    starter: {
      monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_MONTHLY ?? 'pri_starter_monthly',
      annual: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_ANNUAL ?? 'pri_starter_annual',
    },
    growth: {
      monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_MONTHLY ?? 'pri_growth_monthly',
      annual: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_ANNUAL ?? 'pri_growth_annual',
    },
    pro: {
      monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY ?? 'pri_pro_monthly',
      annual: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_ANNUAL ?? 'pri_pro_annual',
    },
  };
  return map[plan][cycle];
}
