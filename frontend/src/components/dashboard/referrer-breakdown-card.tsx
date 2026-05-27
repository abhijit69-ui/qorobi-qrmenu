import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QrCode, Globe } from 'lucide-react';

interface ReferrerBreakdownCardProps {
  data: { referrer: string; count: number; percentage: number }[];
}

function shortenReferrer(ref: string): string {
  if (!ref || ref === 'Direct / QR') return 'Direct / QR';
  try {
    const url = new URL(ref);
    return url.hostname.replace('www.', '');
  } catch {
    return ref.length > 30 ? ref.slice(0, 30) + '…' : ref;
  }
}

export function ReferrerBreakdownCard({ data }: ReferrerBreakdownCardProps) {
  return (
    <Card className='h-full'>
      <CardHeader className='pb-2'>
        <CardTitle className='text-sm font-semibold'>Traffic Sources</CardTitle>
        <p className='text-xs text-muted-foreground'>Where customers come from</p>
      </CardHeader>
      <CardContent className='space-y-3'>
        {data.length === 0 ? (
          <p className='text-sm text-muted-foreground text-center py-4'>No referrer data yet</p>
        ) : (
          data.map((item) => {
            const label = shortenReferrer(item.referrer);
            const isDirect = label === 'Direct / QR';
            return (
              <div key={item.referrer}>
                <div className='flex items-center justify-between mb-1'>
                  <div className='flex items-center gap-1.5'>
                    {isDirect
                      ? <QrCode className='w-3 h-3 text-muted-foreground' />
                      : <Globe className='w-3 h-3 text-muted-foreground' />
                    }
                    <span className='text-xs font-medium truncate max-w-[140px]'>{label}</span>
                  </div>
                  <span className='text-xs text-muted-foreground shrink-0'>
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
                <div className='h-1.5 w-full bg-muted rounded-full overflow-hidden'>
                  <div
                    className='h-full bg-primary rounded-full transition-all'
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
