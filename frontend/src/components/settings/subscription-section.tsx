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
      <div className='flex items-center justify-between flex-wrap gap-3'>
        <div className='flex items-center gap-3'>
          <div className='w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0'>
            <Crown className='w-4 h-4 text-primary' />
          </div>
          <div>
            <p className='text-sm font-semibold capitalize'>{plan ?? 'No plan'}</p>
            <div className='flex items-center gap-1.5 mt-0.5'>
              {status && (
                <Badge variant={statusVariant[status] ?? 'outline'} className='text-[10px] capitalize'>
                  {status.replace('_', ' ')}
                </Badge>
              )}
              {business?.billing_cycle && (
                <span className='text-xs text-muted-foreground capitalize'>
                  · {business.billing_cycle}
                </span>
              )}
            </div>
          </div>
        </div>
        <Button variant='outline' size='sm' asChild>
          <Link href='/billing'>
            Manage Billing
            <ExternalLink className='w-3.5 h-3.5 ml-1.5' />
          </Link>
        </Button>
      </div>

      {business?.current_period_end && (
        <p className='text-xs text-muted-foreground'>
          {business.cancel_at_period_end ? 'Cancels' : 'Renews'} on{' '}
          {new Date(business.current_period_end).toLocaleDateString(undefined, {
            year: 'numeric', month: 'long', day: 'numeric',
          })}
        </p>
      )}
    </Section>
  );
}
