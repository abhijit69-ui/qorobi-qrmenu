'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCurrentBusiness, useUpdateBusiness } from '@/hooks/use-businesses';
import { Section } from './section';

export function BusinessSection() {
  const business = useCurrentBusiness();
  const { mutate, isPending } = useUpdateBusiness();

  const { register, handleSubmit, reset, formState: { isDirty } } = useForm<{ name: string }>({
    defaultValues: { name: '' },
  });

  useEffect(() => {
    if (business) reset({ name: business.name });
  }, [business, reset]);

  function onSubmit({ name }: { name: string }) {
    if (!business) return;
    mutate({ businessId: business.id, name }, {
      onSuccess: () => reset({ name }),
    });
  }

  return (
    <Section id='business' icon={Building2} title='Business' description='Your business identity shown across the app.'>
      <form onSubmit={handleSubmit(onSubmit)} className='space-y-4 max-w-sm'>
        <div className='space-y-1.5'>
          <Label htmlFor='biz_name'>Business Name</Label>
          <Input
            id='biz_name'
            placeholder='Business name'
            {...register('name', { required: true })}
          />
        </div>
        <Button type='submit' size='sm' disabled={!isDirty || isPending || !business}>
          {isPending ? 'Saving…' : 'Save Changes'}
        </Button>
      </form>
    </Section>
  );
}
