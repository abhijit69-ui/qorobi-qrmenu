'use client';

import { Link as LinkIcon, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCurrentBranch } from '@/hooks/use-businesses';
import { Section } from './section';
import { CopyButton } from './section';

export function PublicMenuSection() {
  const branch = useCurrentBranch();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = branch ? `${origin}/m/${branch.slug}` : '';

  return (
    <Section
      id='public-menu'
      icon={LinkIcon}
      title='Public Menu URL'
      description='Share this link with your customers to view the menu.'
    >
      {branch ? (
        <div className='space-y-3 max-w-lg'>
          <div className='flex items-center gap-2'>
            <Input value={url} readOnly className='font-mono text-xs bg-muted/40' />
            <CopyButton value={url} />
            <Button variant='outline' size='sm' asChild className='shrink-0'>
              <a href={url} target='_blank' rel='noopener noreferrer'>
                <ExternalLink className='w-3.5 h-3.5' />
              </a>
            </Button>
          </div>
          <p className='text-xs text-muted-foreground'>
            Currently showing URL for <span className='font-medium'>{branch.name}</span>.
            Switch branches from the sidebar to see other URLs.
          </p>
          {branch.slug_locked && (
            <p className='text-xs text-amber-600 dark:text-amber-400'>
              Slug is locked after first QR download. Edit it from the branch settings panel.
            </p>
          )}
        </div>
      ) : (
        <p className='text-sm text-muted-foreground'>No branch selected.</p>
      )}
    </Section>
  );
}
