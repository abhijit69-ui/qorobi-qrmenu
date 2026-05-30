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
      <CardContent className='p-4 sm:p-6'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0 flex-1 space-y-1'>
            <p className='text-xs sm:text-sm text-muted-foreground truncate'>
              {title}
            </p>
            <p
              className='text-xl sm:text-2xl font-bold tracking-tight truncate'
              title={typeof value === 'string' ? value : undefined}
            >
              {value}
            </p>
            {(change !== undefined || changeLabel) && (
              <div className='flex items-center gap-1 min-w-0'>
                {change !== undefined &&
                  (isPositive ? (
                    <TrendingUp className='w-3 h-3 shrink-0 text-emerald-500' />
                  ) : (
                    <TrendingDown className='w-3 h-3 shrink-0 text-red-500' />
                  ))}
                {change !== undefined && (
                  <span
                    className={cn(
                      'text-xs font-medium shrink-0',
                      isPositive ? 'text-emerald-500' : 'text-red-500',
                    )}
                  >
                    {isPositive ? '+' : ''}
                    {change}%
                  </span>
                )}
                {changeLabel && (
                  <span className='text-xs text-muted-foreground truncate'>
                    {changeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          <div
            className={cn(
              'w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0',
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
