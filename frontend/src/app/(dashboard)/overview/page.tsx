'use client';

import { lazy, Suspense } from 'react';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatCard } from '@/components/dashboard/stat-card';
import { TopItemsCard } from '@/components/dashboard/top-items-card';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { RecentActivity } from '@/components/dashboard/recent-activity';
import { SubscriptionCard } from '@/components/dashboard/subscription-card';
import { Skeleton } from '@/components/ui/skeleton';
import { QrCode, Users, Eye, Trophy } from 'lucide-react';
import {
  useCurrentBusiness,
  useCurrentBranch,
  useBusinesses,
  useBranches,
} from '@/hooks/use-businesses';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import { useFeature } from '@/hooks/use-feature';

const ScansChart = lazy(() => import('@/components/dashboard/scans-chart').then(m => ({ default: m.ScansChart })));
const VisitorsChart = lazy(() => import('@/components/dashboard/visitors-chart').then(m => ({ default: m.VisitorsChart })));

const EMPTY_SCANS = Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return { date: d.toISOString().split('T')[0], count: 0 };
});

export default function OverviewPage() {
  const currentBusiness = useCurrentBusiness();
  const currentBranch = useCurrentBranch();
  const hasAdvanced = useFeature('has_advanced_analytics');

  useBusinesses();
  useBranches(currentBusiness?.id ?? null);

  const { data: analytics, isLoading } = useBranchAnalytics(
    currentBranch?.id ?? null,
  );

  const scansData = analytics?.scans_by_period?.length
    ? analytics.scans_by_period
    : EMPTY_SCANS;

  const topItem = analytics?.top_items?.[0]?.item_name ?? '—';

  return (
    <div className='flex flex-col min-h-full'>
      <PageHeader
        title='Overview'
        description="Here's what's happening with your cafe today."
      />

      <div className='p-4 sm:p-6 space-y-4 sm:space-y-6'>
        {/* Stat Cards */}
        <div className='grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4'>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className='h-[110px] rounded-xl' />
            ))
          ) : (
            <>
              <StatCard
                title='Total Scans'
                value={analytics?.total_scans?.toLocaleString() ?? '0'}
                icon={<QrCode className='w-5 h-5 text-primary' />}
                iconClassName='bg-primary/10'
              />
              <StatCard
                title='Unique Visitors'
                value={analytics?.unique_visitors?.toLocaleString() ?? '0'}
                icon={<Users className='w-5 h-5 text-blue-600' />}
                iconClassName='bg-blue-500/10'
              />
              <StatCard
                title='Item Views'
                value={analytics?.total_item_views?.toLocaleString() ?? '0'}
                icon={<Eye className='w-5 h-5 text-amber-600' />}
                iconClassName='bg-amber-500/10'
              />
              <StatCard
                title='Top Item'
                value={topItem}
                changeLabel={
                  analytics?.top_items?.[0]
                    ? `${analytics.top_items[0].view_count} views`
                    : 'No data yet'
                }
                icon={<Trophy className='w-5 h-5 text-emerald-600' />}
                iconClassName='bg-emerald-500/10'
              />
            </>
          )}
        </div>

        {/* Charts row */}
        <div className='grid grid-cols-1 lg:grid-cols-5 gap-3 sm:gap-4'>
          <div className={hasAdvanced ? 'lg:col-span-3' : 'lg:col-span-5'}>
            {isLoading ? (
              <Skeleton className='h-[320px] rounded-xl' />
            ) : (
              <Suspense fallback={<Skeleton className='h-[320px] rounded-xl' />}>
                <ScansChart data={scansData} />
              </Suspense>
            )}
          </div>
          {hasAdvanced && (
            <div className='lg:col-span-2'>
              {isLoading ? (
                <Skeleton className='h-[320px] rounded-xl' />
              ) : (
                <Suspense fallback={<Skeleton className='h-[320px] rounded-xl' />}>
                  <VisitorsChart
                    total={analytics?.total_scans ?? 0}
                    unique={analytics?.unique_visitors ?? 0}
                    returning={analytics?.returning_visitors ?? 0}
                  />
                </Suspense>
              )}
            </div>
          )}
        </div>

        {/* Bottom row */}
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4'>
          {isLoading ? (
            <>
              <Skeleton className='h-[300px] rounded-xl' />
              <Skeleton className='h-[300px] rounded-xl' />
              <Skeleton className='h-[300px] rounded-xl' />
            </>
          ) : (
            <>
              <TopItemsCard items={analytics?.top_items ?? []} />
              <RecentActivity />
              <div className='flex flex-col gap-3 sm:gap-4'>
                <QuickActions />
                <SubscriptionCard />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
