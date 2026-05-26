import { SidebarTrigger } from '@/components/ui/sidebar';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className='flex h-14 items-center gap-3 border-b px-4 bg-background sticky top-0 z-10'>
      <div className='lg:hidden'>
        <SidebarTrigger />
      </div>
      <div className='flex-1 min-w-0'>
        <h1 className='text-sm font-semibold truncate'>{title}</h1>
        {description && (
          <p className='hidden sm:block text-xs text-muted-foreground truncate'>
            {description}
          </p>
        )}
      </div>
      {actions && <div className='flex items-center gap-2'>{actions}</div>}
    </header>
  );
}
