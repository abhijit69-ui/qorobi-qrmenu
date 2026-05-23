'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, Tooltip } from 'recharts';

interface VisitorsChartProps {
  total: number;
  unique: number;
  returning: number;
}

interface ChartEntry {
  name: string;
  value: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { name: string; value: number; payload: ChartEntry }[];
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  return (
    <div className='bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-sm'>
      <p className='font-medium'>{entry.name}</p>
      <p className='text-muted-foreground'>{entry.value} visitors</p>
    </div>
  );
}

export function VisitorsChart({
  total,
  unique,
  returning,
}: VisitorsChartProps) {
  const newVisitors = unique - returning;

  const data: ChartEntry[] = [
    { name: 'New', value: newVisitors, color: 'var(--color-chart-1)' },
    { name: 'Returning', value: returning, color: 'var(--color-chart-2)' },
  ];

  return (
    <Card className='h-full'>
      <CardHeader className='pb-2'>
        <CardTitle className='text-sm font-semibold'>Visitors</CardTitle>
        <p className='text-xs text-muted-foreground'>New vs returning</p>
      </CardHeader>
      <CardContent className='flex flex-col items-center justify-between h-[calc(100%-4rem)] pt-2'>
        {/* Donut centered */}
        <div className='flex-1 flex items-center justify-center'>
          <div className='relative w-[160px] h-[160px]'>
            <PieChart width={160} height={160}>
              <Pie
                data={data}
                cx={75}
                cy={75}
                innerRadius={48}
                outerRadius={72}
                paddingAngle={3}
                dataKey='value'
                strokeWidth={0}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
            <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none'>
              <p className='text-xl font-bold leading-tight'>{total}</p>
              <p className='text-xs text-muted-foreground'>Total</p>
            </div>
          </div>
        </div>

        {/* Legend at bottom */}
        <div className='w-full space-y-2 pt-4'>
          {data.map((entry) => (
            <div key={entry.name} className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <div
                  className='w-2.5 h-2.5 rounded-full shrink-0'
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
