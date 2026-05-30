'use client';

import { Monitor, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCurrentBranch } from '@/hooks/use-businesses';
import { Section, CopyButton } from './section';

export function DisplayViewSection() {
  const branch = useCurrentBranch();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = branch ? `${origin}/m/${branch.slug}/display` : '';

  return (
    <Section
      id='display-view'
      icon={Monitor}
      title='Display View'
      description='TV / kiosk mode — open on any wall screen or tablet.'
    >
      {branch ? (
        <div className='space-y-3 max-w-lg'>
          <div className='space-y-1.5'>
            <Label className='text-xs'>Display URL</Label>
            <div className='flex items-center gap-2'>
              <Input value={url} readOnly className='font-mono text-xs bg-muted/40' />
              <CopyButton value={url} />
              <Button variant='outline' size='sm' asChild className='shrink-0'>
                <a href={url} target='_blank' rel='noopener noreferrer'>
                  <ExternalLink className='w-3.5 h-3.5' />
                </a>
              </Button>
            </div>
          </div>
          <p className='text-xs text-muted-foreground'>
            The menu auto-cycles through categories every 8 seconds. Currently showing URL for{' '}
            <span className='font-medium'>{branch.name}</span>.
          </p>
        </div>
      ) : (
        <p className='text-sm text-muted-foreground'>No branch selected.</p>
      )}
    </Section>
  );
}
