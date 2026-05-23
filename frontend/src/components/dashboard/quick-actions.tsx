import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Plus, FolderPlus, QrCode, BarChart3 } from 'lucide-react';

const actions = [
  {
    label: 'Add Menu Item',
    icon: Plus,
    href: '/menu',
    className: 'bg-primary/10 text-primary hover:bg-primary/20',
  },
  {
    label: 'Add Category',
    icon: FolderPlus,
    href: '/menu',
    className: 'bg-blue-500/10 text-blue-600 hover:bg-blue-500/20',
  },
  {
    label: 'Generate QR',
    icon: QrCode,
    href: '/qr-codes',
    className: 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20',
  },
  {
    label: 'View Analytics',
    icon: BarChart3,
    href: '/analytics',
    className: 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20',
  },
];

export function QuickActions() {
  return (
    <Card>
      <CardHeader className='py-1 px-4'>
        <CardTitle className='text-sm font-semibold'>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className='px-4 pb-1'>
        <div className='grid grid-cols-2 gap-2'>
          {actions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className={`flex flex-col items-start gap-2.5 rounded-xl px-3 py-3 transition-colors ${action.className}`}
            >
              <action.icon className='w-4 h-4 shrink-0' />
              <span className='text-xs font-medium leading-tight'>
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
