'use client';

import { useState, lazy, Suspense } from 'react';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatCard } from '@/components/dashboard/stat-card';
import { TopItemsCard } from '@/components/dashboard/top-items-card';
import { LanguageBreakdownCard } from '@/components/dashboard/language-breakdown-card';
import { ReferrerBreakdownCard } from '@/components/dashboard/referrer-breakdown-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { QrCode, Users, Eye, RotateCcw, Lock } from 'lucide-react';
import Link from 'next/link';
import { useCurrentBusiness, useBusinesses, useBranches, useCurrentBranch } from '@/hooks/use-businesses';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import { useFeature } from '@/hooks/use-feature';

const ScansChart = lazy(() => import('@/components/dashboard/scans-chart').then(m => ({ default: m.ScansChart })));
const VisitorsChart = lazy(() => import('@/components/dashboard/visitors-chart').then(m => ({ default: m.VisitorsChart })));
const PeakHoursChart = lazy(() => import('@/components/dashboard/peak-hours-chart').then(m => ({ default: m.PeakHoursChart })));

const PERIODS = [
  { label: '7d', value: 7 },
  { label: '14d', value: 14 },
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
] as const;

const EMPTY_SCANS = Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return { date: d.toISOString().split('T')[0], count: 0 };
});

function LockedSection() {
  return (
    <Card className='border-dashed'>
      <CardContent className='flex flex-col items-center justify-center py-10 gap-3 text-center'>
        <div className='w-10 h-10 rounded-full bg-muted flex items-center justify-center'>
          <Lock className='w-4 h-4 text-muted-foreground' />
        </div>
        <div>
          <p className='text-sm font-semibold'>Advanced Analytics</p>
          <p className='text-xs text-muted-foreground mt-1'>
            Peak hours, language breakdown, referrer sources, and extended date ranges.
          </p>
        </div>
        <Button size='sm' asChild>
          <Link href='/billing'>Upgrade to Growth</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState<number>(7);

  const currentBusiness = useCurrentBusiness();
  const currentBranch = useCurrentBranch();
  useBusinesses();
  useBranches(currentBusiness?.id ?? null);

  const hasAdvanced = useFeature('has_advanced_analytics');

  const { data: analytics, isLoading } = useBranchAnalytics(
    currentBranch?.id ?? null,
    { days: hasAdvanced ? days : 7 },
  );

  const scansData = analytics?.scans_by_period?.length ? analytics.scans_by_period : EMPTY_SCANS;
  const returnRate = analytics?.returning_visitors != null && analytics.unique_visitors > 0
    ? Math.round((analytics.returning_visitors / analytics.unique_visitors) * 100)
    : null;

  return (
    <div className='flex flex-col min-h-full'>
      <PageHeader
        title='Analytics'
        description='Track your menu performance and customer behaviour'
        actions={
          hasAdvanced ? (
            <div className='flex items-center gap-1 bg-muted rounded-lg p-1'>
              {PERIODS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setDays(p.value)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    days === p.value
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          ) : null
        }
      />

      <div className='p-4 md:p-6 space-y-6'>
        {/* Stat Cards */}
        <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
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
                title='Return Rate'
                value={returnRate != null ? `${returnRate}%` : '—'}
                changeLabel={returnRate == null ? 'Growth plan' : undefined}
                icon={<RotateCcw className='w-5 h-5 text-emerald-600' />}
                iconClassName='bg-emerald-500/10'
              />
            </>
          )}
        </div>

        {/* Scans + Visitors */}
        <div className='grid grid-cols-1 lg:grid-cols-5 gap-4'>
          <div className={hasAdvanced ? 'lg:col-span-3' : 'lg:col-span-5'}>
            {isLoading ? (
              <Skeleton className='h-[280px] rounded-xl' />
            ) : (
              <Suspense fallback={<Skeleton className='h-[280px] rounded-xl' />}>
                <ScansChart data={scansData} />
              </Suspense>
            )}
          </div>
          {hasAdvanced && (
            <div className='lg:col-span-2'>
              {isLoading ? (
                <Skeleton className='h-[280px] rounded-xl' />
              ) : (
                <Suspense fallback={<Skeleton className='h-[280px] rounded-xl' />}>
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

        {/* Top Items */}
        {isLoading ? (
          <Skeleton className='h-[280px] rounded-xl' />
        ) : (
          <TopItemsCard items={analytics?.top_items ?? []} showViewAll={false} />
        )}

        {/* Advanced section */}
        {!hasAdvanced ? (
          <LockedSection />
        ) : isLoading ? (
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
            <Skeleton className='h-[260px] rounded-xl' />
            <Skeleton className='h-[260px] rounded-xl' />
            <Skeleton className='h-[260px] rounded-xl' />
            <Skeleton className='h-[260px] rounded-xl' />
          </div>
        ) : (
          <>
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
              <Suspense fallback={<Skeleton className='h-[260px] rounded-xl' />}>
                <PeakHoursChart data={analytics?.peak_hours ?? []} />
              </Suspense>
              <LanguageBreakdownCard data={analytics?.language_breakdown ?? []} />
            </div>
            <ReferrerBreakdownCard data={analytics?.referrer_breakdown ?? []} />
          </>
        )}
      </div>
    </div>
  );
}
