'use client';

import Link from 'next/link';
import { CreditCard, Crown, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCurrentBusiness } from '@/hooks/use-businesses';
import { Section } from './section';

export function SubscriptionSection() {
  const business = useCurrentBusiness();

  const plan = business?.subscription_plan;
  const status = business?.subscription_status;

  const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    active: 'default',
    trialing: 'secondary',
    past_due: 'destructive',
    paused: 'outline',
    canceled: 'destructive',
  };

  return (
    <Section id='subscription' icon={CreditCard} title='Subscription' description='Your current plan and billing status.'>
      <div className='flex flex-col gap-6 h-full'>
        {/* Plan identity */}
        <div className='flex items-center gap-4'>
          <div className='w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0'>
            <Crown className='w-5 h-5 text-primary' />
          </div>
          <div className='min-w-0'>
            <p className='text-base font-semibold capitalize truncate'>{plan ?? 'No plan'}</p>
            <div className='flex items-center gap-2 mt-1 flex-wrap'>
              {status && (
                <Badge variant={statusVariant[status] ?? 'outline'} className='text-xs capitalize'>
                  {status.replace('_', ' ')}
                </Badge>
              )}
              {business?.billing_cycle && (
                <span className='text-xs text-muted-foreground capitalize'>
                  {business.billing_cycle} billing
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Renewal info */}
        {business?.current_period_end ? (
          <p className='text-sm text-muted-foreground'>
            {business.cancel_at_period_end ? 'Cancels' : 'Renews'} on{' '}
            <span className='font-medium text-foreground'>
              {new Date(business.current_period_end).toLocaleDateString(undefined, {
                year: 'numeric', month: 'long', day: 'numeric',
              })}
            </span>
          </p>
        ) : (
          <p className='text-sm text-muted-foreground'>No active billing period.</p>
        )}

        {/* CTA */}
        <Button variant='outline' size='sm' asChild className='w-full sm:w-auto'>
          <Link href='/billing'>
            Manage Billing
            <ExternalLink className='w-3.5 h-3.5 ml-1.5' />
          </Link>
        </Button>
      </div>
    </Section>
  );
}
