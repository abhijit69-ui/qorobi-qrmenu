import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface TopItem {
  item_id: string;
  item_name: string;
  view_count: number;
}

interface TopItemsCardProps {
  items: TopItem[];
  showViewAll?: boolean;
  fixedHeight?: boolean;
}

export function TopItemsCard({ items, showViewAll = true, fixedHeight = false }: TopItemsCardProps) {
  const max = items[0]?.view_count ?? 1;

  return (
    <Card className={fixedHeight ? 'flex flex-col h-full' : ''}>
      <CardHeader className='pb-2 flex flex-row items-center justify-between'>
        <div>
          <CardTitle className='text-sm font-semibold'>Top Menu Items</CardTitle>
          <p className='text-xs text-muted-foreground'>Most viewed</p>
        </div>
      </CardHeader>
      <CardContent className={`px-4 pb-0 ${fixedHeight ? 'flex-1 overflow-hidden flex flex-col' : ''}`}>
        <div className={`space-y-4 pr-1 ${fixedHeight ? 'overflow-y-auto flex-1' : ''}`}>
          {items.length === 0 ? (
            <p className='text-sm text-muted-foreground text-center py-6'>
              No data yet. Share your QR code to start tracking.
            </p>
          ) : (
            items.map((item, index) => (
              <div key={item.item_id} className='flex items-center gap-3'>
                <span className='text-xs text-muted-foreground w-4 shrink-0'>
                  {index + 1}
                </span>
                <div className='flex-1 min-w-0'>
                  <p className='text-sm font-medium truncate'>{item.item_name}</p>
                  <div className='mt-1 h-1.5 w-full bg-muted rounded-full overflow-hidden'>
                    <div
                      className='h-full bg-primary rounded-full transition-all'
                      style={{ width: `${(item.view_count / max) * 100}%` }}
                    />
                  </div>
                </div>
                <div className='flex items-center gap-1 shrink-0'>
                  <TrendingUp className='w-3 h-3 text-emerald-500' />
                  <span className='text-xs font-medium'>{item.view_count}</span>
                </div>
              </div>
            ))
          )}
        </div>
        {showViewAll && (
          <div className='pt-3 pb-4 mt-3 border-t border-border'>
            <Link
              href='/analytics'
              className='flex items-center justify-center gap-1.5 w-full text-xs font-medium text-muted-foreground hover:text-foreground rounded-lg py-2 hover:bg-muted transition-colors'
            >
              View All Menu Items
              <ArrowRight className='w-3.5 h-3.5' />
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
