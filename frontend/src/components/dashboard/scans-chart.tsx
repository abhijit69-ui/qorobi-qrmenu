'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ScansChartProps {
  data: { date: string; count: number }[];
}

export function ScansChart({ data }: ScansChartProps) {
  return (
    <Card className=''>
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
          <div className='text-right'>
            <p className='text-2xl font-bold'>
              {data.reduce((sum, d) => sum + d.count, 0).toLocaleString()}
            </p>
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
              <linearGradient id='scanGradient' x1='0' y1='0' x2='0' y2='1'>
                <stop
                  offset='5%'
                  stopColor='hsl(var(--primary))'
                  stopOpacity={0.15}
                />
                <stop
                  offset='95%'
                  stopColor='hsl(var(--primary))'
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray='3 3'
              stroke='hsl(var(--border))'
              vertical={false}
            />
            <XAxis
              dataKey='date'
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => {
                const d = new Date(val);
                return d.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ stroke: 'hsl(var(--border))', strokeWidth: 1 }}
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={(val) =>
                new Date(val).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })
              }
              formatter={(value) => [value ?? 0, 'Scans']}
            />
            <Area
              type='monotone'
              dataKey='count'
              stroke='hsl(var(--primary))'
              strokeWidth={2}
              fill='url(#scanGradient)'
              dot={{ fill: 'hsl(var(--primary))', r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
