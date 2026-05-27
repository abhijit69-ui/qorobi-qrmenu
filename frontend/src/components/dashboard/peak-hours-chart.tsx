'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface PeakHoursChartProps {
  data: { hour: number; count: number }[];
}

function formatHour(h: number) {
  if (h === 0) return '12a';
  if (h < 12) return `${h}a`;
  if (h === 12) return '12p';
  return `${h - 12}p`;
}

export function PeakHoursChart({ data }: PeakHoursChartProps) {
  const max = Math.max(...data.map((d) => d.count), 1);

  // Fill all 24 hours (backend only returns hours with data)
  const full = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: data.find((d) => d.hour === h)?.count ?? 0,
  }));

  return (
    <Card className='h-full'>
      <CardHeader className='pb-2'>
        <CardTitle className='text-sm font-semibold'>Peak Hours</CardTitle>
        <p className='text-xs text-muted-foreground'>Scans by hour of day</p>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width='100%' height={180}>
          <BarChart data={full} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barSize={8}>
            <XAxis
              dataKey='hour'
              tick={{ fontSize: 10, fill: 'var(--color-muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              interval={3}
              tickFormatter={formatHour}
            />
            <YAxis hide />
            <Tooltip
              cursor={{ fill: 'var(--color-muted)', opacity: 0.4 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as { hour: number; count: number };
                return (
                  <div className='bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-sm'>
                    <p className='font-medium'>{formatHour(d.hour)}:00</p>
                    <p className='text-muted-foreground'>{d.count} scans</p>
                  </div>
                );
              }}
            />
            <Bar dataKey='count' radius={[3, 3, 0, 0]}>
              {full.map((entry) => (
                <Cell
                  key={entry.hour}
                  fill={
                    entry.count === max && max > 0
                      ? 'var(--color-primary)'
                      : 'var(--color-primary)'
                  }
                  opacity={max > 0 ? 0.3 + (entry.count / max) * 0.7 : 0.3}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
