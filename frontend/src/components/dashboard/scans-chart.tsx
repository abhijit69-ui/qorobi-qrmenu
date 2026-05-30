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
      <p style={{ color: payload[0].color }}>Scans: {payload[0].value}</p>
    </div>
  );
}

export function ScansChart({ data }: ScansChartProps) {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <Card className='h-full'>
      <CardHeader className='pb-2'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            <CardTitle className='text-sm font-semibold'>
              Scans Over Time
            </CardTitle>
            <p className='text-xs text-muted-foreground mt-0.5 truncate'>
              Daily QR scans for the last 7 days
            </p>
          </div>
          <div className='text-right shrink-0'>
            <p className='text-xl sm:text-2xl font-bold'>{total.toLocaleString()}</p>
            <p className='text-xs text-muted-foreground'>total scans</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width='100%' height={200}>
          <AreaChart
            data={data}
            margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id='scansGradient' x1='0' y1='0' x2='0' y2='1'>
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
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }}
              content={<CustomTooltip />}
            />
            <Area
              type='monotone'
              dataKey='count'
              stroke='var(--color-primary)'
              strokeWidth={2}
              fill='url(#scansGradient)'
              dot={false}
              activeDot={{ r: 5, strokeWidth: 0, fill: 'var(--color-primary)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
