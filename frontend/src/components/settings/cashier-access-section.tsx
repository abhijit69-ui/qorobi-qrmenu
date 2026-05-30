'use client';

import { useState } from 'react';
import { ShoppingBag, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCurrentBranch } from '@/hooks/use-businesses';
import { Section, CopyButton } from './section';
import api from '@/lib/axios';
import { toast } from 'sonner';

export function CashierAccessSection() {
  const branch = useCurrentBranch();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = branch ? `${origin}/cashier/${branch.slug}` : '';

  const [pin, setPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [pinSet, setPinSet] = useState(branch?.cashier_pin_set ?? false);

  // Keep pinSet in sync when branch changes
  if (branch && branch.cashier_pin_set !== pinSet && pin === '') {
    setPinSet(branch.cashier_pin_set);
  }

  async function handleSetPin() {
    if (!branch || pin.length !== 4) return;
    setSaving(true);
    try {
      await api.put(`/branches/${branch.id}/cashier-pin`, { pin });
      setPin('');
      setPinSet(true);
      toast.success('Cashier PIN updated');
    } catch {
      toast.error('Failed to update PIN');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      id='cashier-access'
      icon={ShoppingBag}
      title='Cashier Access'
      description='Give staff access to the orders dashboard without a login.'
    >
      {branch ? (
        <div className='space-y-5'>
          {/* URL row */}
          <div className='space-y-1.5'>
            <Label className='text-xs'>Cashier URL</Label>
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

          {/* PIN row */}
          <div className='space-y-1.5'>
            <Label className='text-xs'>
              Cashier PIN {pinSet && <span className='text-green-600 font-normal'>(set)</span>}
            </Label>
            <div className='flex gap-2'>
              <Input
                type='password'
                inputMode='numeric'
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder='4-digit PIN'
                className='h-8 text-xs w-28 tracking-widest'
              />
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-8 text-xs'
                disabled={pin.length !== 4 || saving}
                onClick={handleSetPin}
              >
                {saving ? <Loader2 className='w-3 h-3 animate-spin' /> : pinSet ? 'Change PIN' : 'Set PIN'}
              </Button>
            </div>
            <p className='text-[10px] text-muted-foreground'>
              {pinSet
                ? 'Enter a new 4-digit PIN to replace the current one. Staff will need to re-enter it on their next session.'
                : 'Staff enter this PIN at the cashier URL to access the orders dashboard. No Clerk account required.'}{' '}
              Sessions last <span className='font-medium'>10 hours</span>.
            </p>
          </div>
        </div>
      ) : (
        <p className='text-sm text-muted-foreground'>No branch selected.</p>
      )}
    </Section>
  );
}
