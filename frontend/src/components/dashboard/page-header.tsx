import { SidebarTrigger } from '@/components/ui/sidebar';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className='flex h-14 items-center gap-3 border-b px-4 bg-background sticky top-0 z-10'>
      <div className='md:hidden'>
        <SidebarTrigger />
      </div>
      <div className='flex-1'>
        <h1 className='text-sm font-semibold'>{title}</h1>
        {description && (
          <p className='text-xs text-muted-foreground'>{description}</p>
        )}
      </div>
      {actions && <div className='flex items-center gap-2'>{actions}</div>}
    </header>
  );
}
