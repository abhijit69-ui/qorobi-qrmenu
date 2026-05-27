'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Section({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className='rounded-xl border bg-card h-full flex flex-col'>
      <div className='px-6 py-5 border-b'>
        <div className='flex items-center gap-2.5'>
          <Icon className='w-4 h-4 text-muted-foreground' />
          <div>
            <h2 className='text-sm font-semibold'>{title}</h2>
            <p className='text-xs text-muted-foreground mt-0.5'>{description}</p>
          </div>
        </div>
      </div>
      <div className='px-6 py-5 space-y-5 flex-1'>{children}</div>
    </section>
  );
}

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button type='button' variant='outline' size='sm' onClick={copy} className='shrink-0'>
      {copied ? <Check className='w-3.5 h-3.5' /> : <Copy className='w-3.5 h-3.5' />}
    </Button>
  );
}
