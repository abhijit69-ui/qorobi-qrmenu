'use client';

import { Eye, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface QrPerformanceProps {
  totalScans: number;
  uniqueVisitors: number;
  scansLast7Days: { date: string; count: number }[];
  themeColor: string;
}

export function QrPerformance({
  totalScans,
  uniqueVisitors,
  scansLast7Days,
  themeColor,
}: QrPerformanceProps) {
  return (
    <div className='rounded-xl border bg-card p-6 space-y-6'>
      <div className='flex items-center justify-between'>
        <h3 className='text-base font-semibold'>QR Code Performance</h3>
        <span className='text-sm text-muted-foreground'>Last 7 days</span>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 gap-3'>
        <div className='rounded-lg bg-muted/50 p-4 space-y-2'>
          <div className='flex items-center gap-1.5'>
            <Eye className='w-4 h-4 text-muted-foreground' />
            <span className='text-sm text-muted-foreground'>Total Scans</span>
          </div>
          <p className='text-2xl font-bold'>{totalScans.toLocaleString()}</p>
        </div>
        <div className='rounded-lg bg-muted/50 p-4 space-y-2'>
          <div className='flex items-center gap-1.5'>
            <Users className='w-4 h-4 text-muted-foreground' />
            <span className='text-sm text-muted-foreground'>
              Unique Visitors
            </span>
          </div>
          <p className='text-2xl font-bold'>
            {uniqueVisitors.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className='h-48'>
        <ResponsiveContainer width='100%' height='100%'>
          <AreaChart
            data={scansLast7Days}
            margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
          >
            <defs>
              <linearGradient id='scanGradient' x1='0' y1='0' x2='0' y2='1'>
                <stop offset='0%' stopColor={themeColor} stopOpacity={0.3} />
                <stop offset='100%' stopColor={themeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey='date'
              tick={{ fontSize: 10 }}
              tickFormatter={(v) =>
                new Date(v).toLocaleDateString('en', {
                  month: 'short',
                  day: 'numeric',
                })
              }
              axisLine={false}
              tickLine={false}
            />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
              labelFormatter={(v) =>
                new Date(v).toLocaleDateString('en', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              }
            />
            <Area
              type='monotone'
              dataKey='count'
              stroke={themeColor}
              strokeWidth={2}
              fill='url(#scanGradient)'
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
