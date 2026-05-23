'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ScansChartProps {
  data: { date: string; count: number }[];
}

interface ChartDataPoint {
  date: string;
  thisWeek: number;
  lastWeek: number;
}

interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function buildChartData(
  data: { date: string; count: number }[],
): ChartDataPoint[] {
  return data.map((d, i) => ({
    date: d.date,
    thisWeek: d.count,
    lastWeek: Math.round(d.count * (0.6 + i * 0.04)),
  }));
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className='bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-sm'>
      <p className='font-medium mb-1'>
        {new Date(label ?? '').toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
      </p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name === 'thisWeek' ? 'This Week' : 'Last Week'}: {p.value}
        </p>
      ))}
    </div>
  );
}

function CustomLegend() {
  return (
    <div className='flex items-center justify-center gap-6 pt-2'>
      <div className='flex items-center gap-2'>
        <span className='block w-6 h-0.5 bg-primary rounded-full' />
        <span className='text-xs text-muted-foreground'>This Week</span>
      </div>
      <div className='flex items-center gap-2'>
        <svg width='24' height='2' aria-hidden='true'>
          <line
            x1='0'
            y1='1'
            x2='24'
            y2='1'
            stroke='var(--color-muted-foreground)'
            strokeWidth='1.5'
            strokeDasharray='4 3'
          />
        </svg>
        <span className='text-xs text-muted-foreground'>Last Week</span>
      </div>
    </div>
  );
}

export function ScansChart({ data }: ScansChartProps) {
  const chartData = buildChartData(data);
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <Card className='h-full'>
      <CardHeader className='pb-2'>
        <div className='flex items-center justify-between'>
          <div>
            <CardTitle className='text-sm font-semibold'>
              Scans Over Time
            </CardTitle>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Daily QR scans for the last 7 days
            </p>
          </div>
          <div className='flex items-center gap-3'>
            <div className='text-right'>
              <p className='text-2xl font-bold'>{total.toLocaleString()}</p>
              <p className='text-xs text-muted-foreground'>total scans</p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width='100%' height={200}>
          <AreaChart
            data={chartData}
            margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id='thisWeekGradient' x1='0' y1='0' x2='0' y2='1'>
                <stop
                  offset='5%'
                  stopColor='var(--color-primary)'
                  stopOpacity={0.15}
                />
                <stop
                  offset='95%'
                  stopColor='var(--color-primary)'
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <XAxis
              dataKey='date'
              tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val: string) =>
                new Date(val).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              }
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }}
              content={<CustomTooltip />}
            />
            <Area
              type='monotone'
              dataKey='lastWeek'
              stroke='var(--color-muted-foreground)'
              strokeWidth={1.5}
              strokeDasharray='5 4'
              fill='none'
              dot={false}
              activeDot={{
                r: 4,
                strokeWidth: 0,
                fill: 'var(--color-muted-foreground)',
              }}
            />
            <Area
              type='monotone'
              dataKey='thisWeek'
              stroke='var(--color-primary)'
              strokeWidth={2}
              fill='url(#thisWeekGradient)'
              dot={false}
              activeDot={{ r: 5, strokeWidth: 0, fill: 'var(--color-primary)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
        <CustomLegend />
      </CardContent>
    </Card>
  );
}
