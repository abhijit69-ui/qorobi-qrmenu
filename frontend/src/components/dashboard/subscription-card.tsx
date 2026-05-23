import { Card, CardContent } from '@/components/ui/card';
import { Crown, GitBranch, Languages, Zap } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

const features = [
  { icon: GitBranch, label: '1 branch included' },
  { icon: Languages, label: '3 languages' },
  { icon: Zap, label: 'Basic analytics' },
];

export function SubscriptionCard() {
  return (
    <Card>
      <CardContent className='px-4 py-1 space-y-2'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <Crown className='w-4 h-4 text-primary' />
            <p className='text-sm font-semibold'>Starter Plan</p>
          </div>
          <Badge
            variant='secondary'
            className='bg-emerald-500/10 text-emerald-600 border-0 text-xs'
          >
            Active
          </Badge>
        </div>

        {/* Price */}
        <div>
          <p className='text-xl font-bold'>
            $9.00
            <span className='text-xs font-normal text-muted-foreground'>
              {' '}
              /month
            </span>
          </p>
          <p className='text-xs text-muted-foreground'>
            Next billing: June 18, 2025
          </p>
        </div>

        {/* Features */}
        <div className='space-y-1.5'>
          {features.map((f) => (
            <div key={f.label} className='flex items-center gap-2'>
              <f.icon className='w-3 h-3 text-muted-foreground' />
              <span className='text-xs text-muted-foreground'>{f.label}</span>
            </div>
          ))}
        </div>

        {/* Single CTA */}
        <Link
          href='/settings/billing'
          className='block w-full text-center text-xs bg-muted text-foreground rounded-lg py-2 font-medium hover:bg-muted/80 transition-colors mt-1'
        >
          Manage Subscription
        </Link>
      </CardContent>
    </Card>
  );
}
