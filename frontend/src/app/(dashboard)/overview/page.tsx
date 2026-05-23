import { PageHeader } from '@/components/dashboard/page-header';
import { StatCard } from '@/components/dashboard/stat-card';
import { ScansChart } from '@/components/dashboard/scans-chart';
import { TopItemsCard } from '@/components/dashboard/top-items-card';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { RecentActivity } from '@/components/dashboard/recent-activity';
import { SubscriptionCard } from '@/components/dashboard/subscription-card';
import { QrCode, Users, Eye, Trophy } from 'lucide-react';
import { VisitorsChart } from '@/components/dashboard/visitors-chart';

// Mock data — will come from API once we wire TanStack Query
const mockScans = [
  { date: '2025-05-14', count: 120 },
  { date: '2025-05-15', count: 180 },
  { date: '2025-05-16', count: 150 },
  { date: '2025-05-17', count: 320 },
  { date: '2025-05-18', count: 280 },
  { date: '2025-05-19', count: 310 },
  { date: '2025-05-20', count: 390 },
];

const mockTopItems = [
  { item_id: '1', item_name: 'Truffle Pasta', view_count: 328 },
  { item_id: '2', item_name: 'Classic Cheesecake', view_count: 280 },
  { item_id: '3', item_name: 'Iced Caramel Latte', view_count: 245 },
  { item_id: '4', item_name: 'Margherita Pizza', view_count: 198 },
  { item_id: '5', item_name: 'Caesar Salad', view_count: 135 },
];

export default function OverviewPage() {
  return (
    <div className='flex flex-col min-h-full'>
      <PageHeader
        title='Overview'
        description="Here's what's happening with your cafe today."
      />

      <div className='p-6 space-y-6'>
        {/* Stat Cards */}
        <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
          <StatCard
            title='Total Scans'
            value='1,248'
            change={18.6}
            changeLabel='vs last week'
            icon={<QrCode className='w-5 h-5 text-primary' />}
            iconClassName='bg-primary/10'
          />
          <StatCard
            title='Unique Visitors'
            value='864'
            change={14.2}
            changeLabel='vs last week'
            icon={<Users className='w-5 h-5 text-blue-600' />}
            iconClassName='bg-blue-500/10'
          />
          <StatCard
            title='Item Views'
            value='3,215'
            change={21.4}
            changeLabel='vs last week'
            icon={<Eye className='w-5 h-5 text-amber-600' />}
            iconClassName='bg-amber-500/10'
          />
          <StatCard
            title='Top Item'
            value='Truffle Pasta'
            changeLabel='328 views'
            icon={<Trophy className='w-5 h-5 text-emerald-600' />}
            iconClassName='bg-emerald-500/10'
          />
        </div>

        {/* Charts row — Scans takes 2 cols, Visitors takes 1 */}
        <div className='grid grid-cols-1 lg:grid-cols-5 gap-4'>
          <div className='lg:col-span-3'>
            <ScansChart data={mockScans} />
          </div>
          <div className='lg:col-span-2'>
            <VisitorsChart total={864} unique={777} returning={259} />
          </div>
        </div>

        {/* Bottom row — Top Items | Recent Activity | Quick Actions + Subscription stacked */}
        {/* Bottom row */}
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-4'>
          <TopItemsCard items={mockTopItems} />
          <RecentActivity />
          <div className='flex flex-col gap-4'>
            <QuickActions />
            <SubscriptionCard />
          </div>
        </div>
      </div>
    </div>
  );
}
