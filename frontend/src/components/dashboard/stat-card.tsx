import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ReactNode;
  iconClassName?: string;
}

export function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon,
  iconClassName,
}: StatCardProps) {
  const isPositive = change !== undefined && change >= 0;

  return (
    <Card className='relative overflow-hidden'>
      <CardContent className='p-6'>
        <div className='flex items-start justify-between'>
          <div className='space-y-1'>
            <p className='text-sm text-muted-foreground'>{title}</p>
            <p className='text-2xl font-bold tracking-tight'>{value}</p>
            {change !== undefined && (
              <div className='flex items-center gap-1'>
                {isPositive ? (
                  <TrendingUp className='w-3 h-3 text-emerald-500' />
                ) : (
                  <TrendingDown className='w-3 h-3 text-red-500' />
                )}
                <span
                  className={cn(
                    'text-xs font-medium',
                    isPositive ? 'text-emerald-500' : 'text-red-500',
                  )}
                >
                  {isPositive ? '+' : ''}
                  {change}%
                </span>
                {changeLabel && (
                  <span className='text-xs text-muted-foreground'>
                    {changeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          <div
            className={cn(
              'w-10 h-10 rounded-lg flex items-center justify-center',
              iconClassName ?? 'bg-primary/10',
            )}
          >
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
