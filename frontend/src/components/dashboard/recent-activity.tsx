import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  UtensilsCrossed,
  QrCode,
  RefreshCw,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

const activities = [
  {
    id: 1,
    icon: UtensilsCrossed,
    iconClass: 'bg-primary/10 text-primary',
    title: 'Menu item added',
    subtitle: 'Chicken Alfredo',
    time: '2h ago',
  },
  {
    id: 2,
    icon: RefreshCw,
    iconClass: 'bg-blue-500/10 text-blue-600',
    title: 'Menu updated',
    subtitle: 'Beverages category',
    time: '4h ago',
  },
  {
    id: 3,
    icon: QrCode,
    iconClass: 'bg-emerald-500/10 text-emerald-600',
    title: 'QR code downloaded',
    subtitle: 'Main Branch',
    time: '6h ago',
  },
  {
    id: 4,
    icon: CreditCard,
    iconClass: 'bg-amber-500/10 text-amber-600',
    title: 'Subscription active',
    subtitle: 'Starter Plan',
    time: '1d ago',
  },
];

export function RecentActivity() {
  return (
    <Card className='h-full flex flex-col'>
      <CardHeader className='pb-2 flex flex-row items-center justify-between'>
        <div>
          <CardTitle className='text-sm font-semibold'>
            Recent Activity
          </CardTitle>
          <p className='text-xs text-muted-foreground'>Latest changes</p>
        </div>
      </CardHeader>
      {/* <CardContent className='px-4 pb-4 flex flex-col flex-1'>
        <div className='flex flex-col space-y-6 flex-1'>
          {activities.map((activity) => (
            <div key={activity.id} className='flex items-center gap-3'>
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${activity.iconClass}`}
              >
                <activity.icon className='w-4 h-4' />
              </div>
              <div className='flex-1 min-w-0'>
                <p className='text-sm font-medium'>{activity.title}</p>
                <p className='text-xs text-muted-foreground'>
                  {activity.subtitle}
                </p>
              </div>
              <span className='text-xs text-muted-foreground shrink-0'>
                {activity.time}
              </span>
            </div>
          ))}
        </div>
        <div className='pt-4 mt-4 border-t border-border'>
          <Link
            href='/analytics'
            className='flex items-center justify-center gap-1.5 w-full text-xs font-medium text-muted-foreground hover:text-foreground rounded-lg py-2 hover:bg-muted transition-colors'
          >
            View All Activity
            <ArrowRight className='w-3.5 h-3.5' />
          </Link>
        </div>
      </CardContent> */}

      <CardContent>
        <div className='flex flex-col items-center justify-center py-8 text-center'>
          <div className='w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3'>
            <RefreshCw className='w-5 h-5 text-muted-foreground' />
          </div>
          <p className='text-sm font-medium'>No activity yet</p>
          <p className='text-xs text-muted-foreground mt-1'>
            Actions like menu updates and QR downloads will appear here.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
