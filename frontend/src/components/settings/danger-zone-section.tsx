'use client';

import { useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { toast } from 'sonner';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useCurrentBusiness } from '@/hooks/use-businesses';
import { deleteAccount } from '@/lib/api/auth';
import { Section } from './section';

export function DangerZoneSection() {
  const business = useCurrentBusiness();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [deleting, setDeleting] = useState(false);

  const confirmText = business?.name ?? 'delete my account';
  const confirmed = input.trim() === confirmText;

  async function handleDelete() {
    if (!confirmed) return;
    setDeleting(true);
    try {
      await deleteAccount();
      await signOut({ redirectUrl: '/' });
    } catch {
      toast.error('Failed to delete account. Please try again or contact support.');
      setDeleting(false);
    }
  }

  return (
    <Section
      id='danger-zone'
      icon={AlertTriangle}
      title='Danger Zone'
      description='Irreversible actions. Proceed with caution.'
    >
      <div className='flex items-center justify-between flex-wrap gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3'>
        <div>
          <p className='text-sm font-medium'>Delete Account</p>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Permanently deletes your account, all branches, menus, and data.
          </p>
        </div>
        <Button variant='destructive' size='sm' onClick={() => { setInput(''); setOpen(true); }}>
          Delete Account
        </Button>
      </div>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className='space-y-3'>
                <p>
                  This will permanently delete your account and all associated data including
                  branches, menus, and analytics. <strong>This cannot be undone.</strong>
                </p>
                <div className='space-y-1.5'>
                  <p className='text-sm'>
                    Type <span className='font-semibold text-foreground'>{confirmText}</span> to confirm:
                  </p>
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={confirmText}
                    autoComplete='off'
                    onPaste={(e) => e.preventDefault()}
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button
              variant='destructive'
              disabled={!confirmed || deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting…' : 'Delete Account'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
}
