'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Section } from './section';
import { AvatarManager } from './avatar-manager';

export function ProfileSection() {
  const { user, isLoaded } = useUser();
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { isDirty } } = useForm<{ full_name: string }>({
    defaultValues: { full_name: '' },
  });

  useEffect(() => {
    if (isLoaded && user) {
      reset({ full_name: user.fullName ?? '' });
    }
  }, [isLoaded, user, reset]);

  async function onSubmit({ full_name }: { full_name: string }) {
    if (!user) return;
    setSaving(true);
    try {
      const parts = full_name.trim().split(' ');
      await user.update({
        firstName: parts[0] ?? '',
        lastName: parts.slice(1).join(' ') || undefined,
      });
      toast.success('Profile updated');
      reset({ full_name: full_name.trim() });
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section id='profile' icon={User} title='Profile' description='Your personal account details.'>
      <div className='flex gap-6 items-start'>
        <form onSubmit={handleSubmit(onSubmit)} className='flex-1 space-y-4 min-w-0'>
          <div className='space-y-1.5'>
            <Label htmlFor='full_name'>Display Name</Label>
            <Input
              id='full_name'
              placeholder='Your name'
              {...register('full_name', { required: true })}
            />
          </div>
          <div className='space-y-1.5'>
            <Label>Email</Label>
            <Input
              value={user?.primaryEmailAddress?.emailAddress ?? ''}
              readOnly
              className='text-muted-foreground bg-muted/40'
            />
            <p className='text-xs text-muted-foreground'>Managed by your auth provider.</p>
          </div>
          <Button type='submit' size='sm' disabled={!isDirty || saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </form>
        {user && <AvatarManager user={user} />}
      </div>
    </Section>
  );
}
