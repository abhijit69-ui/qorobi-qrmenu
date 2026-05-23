'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface VisitorsChartProps {
  total: number;
  unique: number;
  returning: number;
}

export function VisitorsChart({
  total,
  unique,
  returning,
}: VisitorsChartProps) {
  const newVisitors = unique - returning;
  const data = [
    { name: 'New', value: newVisitors, color: 'hsl(var(--primary))' },
    { name: 'Returning', value: returning, color: 'hsl(var(--primary) / 0.5)' },
  ];

  return (
    <Card>
      <CardHeader className='pb-0'>
        <CardTitle className='text-sm font-semibold'>Visitors</CardTitle>
        <p className='text-xs text-muted-foreground'>New vs returning</p>
      </CardHeader>
      <CardContent>
        <div className='flex items-center justify-center'>
          <div className='relative'>
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie
                  data={data}
                  cx='50%'
                  cy='50%'
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey='value'
                  strokeWidth={0}
                >
                  {data.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [value, '']}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none'>
              <p className='text-2xl font-bold'>{total}</p>
              <p className='text-xs text-muted-foreground'>Total</p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className='space-y-2 mt-2'>
          {data.map((entry) => (
            <div key={entry.name} className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <div
                  className='w-2.5 h-2.5 rounded-full'
                  style={{ backgroundColor: entry.color }}
                />
                <span className='text-xs text-muted-foreground'>
                  {entry.name}
                </span>
              </div>
              <div className='flex items-center gap-1'>
                <span className='text-xs font-semibold'>{entry.value}</span>
                <span className='text-xs text-muted-foreground'>
                  ({total > 0 ? Math.round((entry.value / total) * 100) : 0}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
