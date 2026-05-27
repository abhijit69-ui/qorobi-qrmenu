import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const LANG_LABELS: Record<string, string> = {
  en: '🇬🇧 English',
  th: '🇹🇭 Thai',
  id: '🇮🇩 Indonesian',
  ms: '🇲🇾 Malay',
  vi: '🇻🇳 Vietnamese',
  ar: '🇸🇦 Arabic',
};

interface LanguageBreakdownCardProps {
  data: { language: string; count: number; percentage: number }[];
}

export function LanguageBreakdownCard({ data }: LanguageBreakdownCardProps) {
  return (
    <Card className='h-full'>
      <CardHeader className='pb-2'>
        <CardTitle className='text-sm font-semibold'>Language Breakdown</CardTitle>
        <p className='text-xs text-muted-foreground'>How customers browse your menu</p>
      </CardHeader>
      <CardContent className='space-y-3'>
        {data.length === 0 ? (
          <p className='text-sm text-muted-foreground text-center py-4'>No data yet</p>
        ) : (
          data.map((item) => (
            <div key={item.language}>
              <div className='flex items-center justify-between mb-1'>
                <span className='text-xs font-medium'>
                  {LANG_LABELS[item.language] ?? item.language.toUpperCase()}
                </span>
                <span className='text-xs text-muted-foreground'>
                  {item.count} ({item.percentage}%)
                </span>
              </div>
              <div className='h-1.5 w-full bg-muted rounded-full overflow-hidden'>
                <div
                  className='h-full bg-primary rounded-full transition-all'
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
