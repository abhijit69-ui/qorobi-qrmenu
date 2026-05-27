'use client';

import { useForm } from 'react-hook-form';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CURRENCIES, TIMEZONES } from '@/lib/constants';
import { useCreateBranch } from '@/hooks/use-businesses';
import { useIsMobile } from '@/hooks/use-mobile';

interface FormValues {
  name: string;
  theme_color: string;
  currency: string;
  timezone: string;
}

interface Props {
  businessId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateBranchSheet({ businessId, open, onOpenChange }: Props) {
  const { mutate, isPending } = useCreateBranch(businessId);
  const isMobile = useIsMobile();

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } =
    useForm<FormValues>({
      defaultValues: {
        name: '',
        theme_color: '#7C3AED',
        currency: 'USD',
        timezone: 'Asia/Singapore',
      },
    });

  const themeColor = watch('theme_color');

  function onSubmit(values: FormValues) {
    mutate(values, {
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className={
          isMobile
            ? 'p-0 data-[side=bottom]:h-[80svh] rounded-t-2xl flex flex-col overflow-hidden'
            : 'p-0 w-96 flex flex-col overflow-hidden'
        }
      >
        <SheetHeader className='px-6 pt-6 pb-4 border-b shrink-0'>
          <SheetTitle>New Branch</SheetTitle>
          <SheetDescription>
            Add a new location to your business.
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className='flex flex-col flex-1 overflow-y-auto'
        >
          <div className='px-6 py-5 space-y-5 flex-1'>
            {/* Name */}
            <div className='space-y-1.5'>
              <Label htmlFor='branch-name'>Branch Name</Label>
              <Input
                id='branch-name'
                placeholder='e.g. Downtown'
                {...register('name', { required: 'Name is required' })}
              />
              {errors.name && (
                <p className='text-xs text-destructive'>{errors.name.message}</p>
              )}
            </div>

            {/* Theme Color */}
            <div className='space-y-1.5'>
              <Label htmlFor='theme-color'>Theme Color</Label>
              <div className='flex items-center gap-3'>
                <input
                  id='theme-color'
                  type='color'
                  className='w-10 h-10 rounded-lg border cursor-pointer p-0.5 bg-transparent'
                  {...register('theme_color')}
                  value={themeColor}
                  onChange={(e) => setValue('theme_color', e.target.value)}
                />
                <Input
                  className='font-mono uppercase'
                  maxLength={7}
                  {...register('theme_color')}
                  value={themeColor}
                  onChange={(e) => setValue('theme_color', e.target.value)}
                />
              </div>
            </div>

            {/* Currency */}
            <div className='space-y-1.5'>
              <Label>Currency</Label>
              <Select
                defaultValue='USD'
                onValueChange={(v) => setValue('currency', v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Timezone */}
            <div className='space-y-1.5'>
              <Label>Timezone</Label>
              <Select
                defaultValue='Asia/Singapore'
                onValueChange={(v) => setValue('timezone', v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='px-6 py-4 border-t shrink-0'>
            <Button type='submit' className='w-full' disabled={isPending}>
              {isPending ? 'Creating…' : 'Create Branch'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
