'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Crown, GitBranch, Languages } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentBusiness } from '@/hooks/use-businesses';
import { useCurrentPlan } from '@/hooks/use-feature';
import { SUBSCRIPTION_PLANS } from '@/lib/constants';

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  active: { label: 'Active', className: 'bg-emerald-500/10 text-emerald-600' },
  trialing: { label: 'Trial', className: 'bg-blue-500/10 text-blue-600' },
  past_due: { label: 'Past Due', className: 'bg-amber-500/10 text-amber-600' },
  paused: { label: 'Paused', className: 'bg-gray-500/10 text-gray-600' },
  canceled: { label: 'Canceled', className: 'bg-red-500/10 text-red-600' },
  incomplete: { label: 'No Plan', className: 'bg-gray-500/10 text-gray-600' },
};

export function SubscriptionCard() {
  const business = useCurrentBusiness();
  const currentPlan = useCurrentPlan();

  if (!business) {
    return (
      <Card>
        <CardContent className='px-4 py-3 space-y-2'>
          <Skeleton className='h-4 w-24' />
          <Skeleton className='h-6 w-16' />
          <Skeleton className='h-3 w-32' />
        </CardContent>
      </Card>
    );
  }

  const plan = currentPlan ? SUBSCRIPTION_PLANS[currentPlan] : null;
  const status = business.subscription_status ?? 'incomplete';
  const badge = STATUS_BADGE[status] ?? STATUS_BADGE.incomplete;

  return (
    <Card>
      <CardContent className='px-4 py-1 space-y-2'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <Crown className='w-4 h-4 text-primary' />
            <p className='text-sm font-semibold'>
              {plan ? `${plan.name} Plan` : 'No Plan'}
            </p>
          </div>
          <Badge variant='secondary' className={`${badge.className} border-0 text-xs`}>
            {badge.label}
          </Badge>
        </div>

        {/* Price */}
        {plan && (
          <div>
            <p className='text-xl font-bold'>
              ${plan.price}.00
              <span className='text-xs font-normal text-muted-foreground'>
                {' '}/{business.billing_cycle === 'annual' ? 'year' : 'month'}
              </span>
            </p>
            {business.current_period_end && status === 'active' && (
              <p className='text-xs text-muted-foreground'>
                Next billing: {new Date(business.current_period_end).toLocaleDateString()}
              </p>
            )}
            {business.cancel_at_period_end && business.current_period_end && (
              <p className='text-xs text-destructive'>
                Cancels {new Date(business.current_period_end).toLocaleDateString()}
              </p>
            )}
            {status === 'trialing' && business.trial_ends_at && (
              <p className='text-xs text-muted-foreground'>
                Trial ends {new Date(business.trial_ends_at).toLocaleDateString()}
              </p>
            )}
          </div>
        )}

        {/* Features */}
        {plan && (
          <div className='space-y-1.5'>
            <div className='flex items-center gap-2'>
              <GitBranch className='w-3 h-3 text-muted-foreground' />
              <span className='text-xs text-muted-foreground'>
                {plan.branches} branch{plan.branches > 1 ? 'es' : ''} included
              </span>
            </div>
            <div className='flex items-center gap-2'>
              <Languages className='w-3 h-3 text-muted-foreground' />
              <span className='text-xs text-muted-foreground'>
                {plan.languages} languages
              </span>
            </div>
          </div>
        )}

        {/* CTA */}
        <Link
          href='/billing'
          className='block w-full text-center text-xs bg-muted text-foreground rounded-lg py-2 font-medium hover:bg-muted/80 transition-colors mt-1'
        >
          {status === 'incomplete' || status === 'canceled' ? 'Choose a Plan' : 'Manage Subscription'}
        </Link>
      </CardContent>
    </Card>
  );
}
