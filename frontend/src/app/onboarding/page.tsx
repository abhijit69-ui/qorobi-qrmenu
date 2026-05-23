'use client';

import { useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, MapPin, Palette, CheckCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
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
import {
  useCreateBusiness,
  useCreateBranch,
  useFinishOnboarding,
} from '@/hooks/use-onboarding';

// ─── Schemas ─────────────────────────────────────────────────────

const businessSchema = z.object({
  name: z.string().min(2, 'Business name must be at least 2 characters'),
});

const branchSchema = z.object({
  name: z.string().min(2, 'Branch name must be at least 2 characters'),
  address: z.string().optional(),
  currency: z.string().min(3).max(3),
  timezone: z.string().min(1, 'Please select a timezone'),
  theme_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color'),
});

type BusinessForm = z.infer<typeof businessSchema>;
type BranchForm = z.infer<typeof branchSchema>;

// ─── Constants ───────────────────────────────────────────────────

const CURRENCIES = [
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'SGD', label: 'SGD — Singapore Dollar' },
  { value: 'MYR', label: 'MYR — Malaysian Ringgit' },
  { value: 'THB', label: 'THB — Thai Baht' },
  { value: 'IDR', label: 'IDR — Indonesian Rupiah' },
  { value: 'PHP', label: 'PHP — Philippine Peso' },
  { value: 'VND', label: 'VND — Vietnamese Dong' },
  { value: 'AED', label: 'AED — UAE Dirham' },
];

const TIMEZONES = [
  { value: 'Asia/Singapore', label: 'Singapore (GMT+8)' },
  { value: 'Asia/Kuala_Lumpur', label: 'Kuala Lumpur (GMT+8)' },
  { value: 'Asia/Bangkok', label: 'Bangkok (GMT+7)' },
  { value: 'Asia/Jakarta', label: 'Jakarta (GMT+7)' },
  { value: 'Asia/Manila', label: 'Manila (GMT+8)' },
  { value: 'Asia/Ho_Chi_Minh', label: 'Ho Chi Minh City (GMT+7)' },
  { value: 'Asia/Dubai', label: 'Dubai (GMT+4)' },
  { value: 'Asia/Kolkata', label: 'India (GMT+5:30)' },
];

const THEME_COLORS = [
  '#7C3AED',
  '#2563EB',
  '#059669',
  '#D97706',
  '#DC2626',
  '#DB2777',
  '#0891B2',
  '#374151',
];

const STEPS = [
  { id: 1, label: 'Your Business', icon: Building2 },
  { id: 2, label: 'First Branch', icon: MapPin },
  { id: 3, label: 'Branding', icon: Palette },
];

// ─── Component ───────────────────────────────────────────────────

export default function OnboardingPage() {
  const { user } = useUser();

  const [step, setStep] = useState(1);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('');

  const createBusinessMutation = useCreateBusiness();
  const createBranchMutation = useCreateBranch();
  const finishMutation = useFinishOnboarding();

  const businessForm = useForm<BusinessForm>({
    resolver: zodResolver(businessSchema),
    defaultValues: { name: '' },
  });

  const branchForm = useForm<BranchForm>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: '',
      address: '',
      currency: 'USD',
      timezone: 'Asia/Singapore',
      theme_color: '#7C3AED',
    },
  });

  // ─── Handlers ──────────────────────────────────────────────────

  async function handleBusinessSubmit(data: BusinessForm) {
    const business = await createBusinessMutation.mutateAsync(data.name);
    setBusinessId(business.id);
    setBusinessName(business.name);
    setStep(2);
  }

  async function handleBranchSubmit(data: BranchForm) {
    if (!businessId) return;
    await createBranchMutation.mutateAsync({
      ...data,
      business_id: businessId,
    });
    setStep(3);
  }

  // ─── Render ────────────────────────────────────────────────────

  return (
    <div className='min-h-screen bg-background flex flex-col'>
      {/* Header */}
      <header className='border-b px-6 py-4 flex items-center gap-3'>
        <div className='w-7 h-7 rounded-lg bg-primary flex items-center justify-center'>
          <span className='text-primary-foreground font-bold text-xs'>S</span>
        </div>
        <span className='font-semibold text-sm'>Servora</span>
      </header>

      <div className='flex-1 flex items-center justify-center px-4 py-12'>
        <div className='w-full max-w-md space-y-8'>
          {/* Progress steps */}
          <div className='flex items-center justify-center gap-2'>
            {STEPS.map((s, i) => (
              <div key={s.id} className='flex items-center gap-2'>
                <div className='flex flex-col items-center gap-1'>
                  <div
                    className={cn(
                      'w-9 h-9 rounded-full flex items-center justify-center transition-colors',
                      step >= s.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {step > s.id ? (
                      <CheckCircle className='w-4 h-4' />
                    ) : (
                      <s.icon className='w-4 h-4' />
                    )}
                  </div>
                  <span className='text-xs text-muted-foreground hidden sm:block'>
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      'w-16 h-0.5 mb-4 transition-colors',
                      step > s.id ? 'bg-primary' : 'bg-muted',
                    )}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step 1 — Business */}
          {step === 1 && (
            <div className='space-y-6'>
              <div className='text-center space-y-1'>
                <h1 className='text-2xl font-bold'>
                  Welcome{user?.firstName ? `, ${user.firstName}` : ''}! 👋
                </h1>
                <p className='text-sm text-muted-foreground'>
                  Let&apos;s set up your restaurant. This takes less than 2
                  minutes.
                </p>
              </div>

              <form
                onSubmit={businessForm.handleSubmit(handleBusinessSubmit)}
                className='space-y-4'
              >
                <div className='space-y-2'>
                  <Label htmlFor='business-name'>
                    What&apos;s your restaurant or café called?
                  </Label>
                  <Input
                    id='business-name'
                    placeholder='e.g. The Brew House'
                    {...businessForm.register('name')}
                  />
                  {businessForm.formState.errors.name && (
                    <p className='text-xs text-destructive'>
                      {businessForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <Button
                  type='submit'
                  className='w-full'
                  disabled={createBusinessMutation.isPending}
                >
                  {createBusinessMutation.isPending ? (
                    <>
                      <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                      Creating...
                    </>
                  ) : (
                    'Continue →'
                  )}
                </Button>
              </form>
            </div>
          )}

          {/* Step 2 — Branch */}
          {step === 2 && (
            <div className='space-y-6'>
              <div className='text-center space-y-1'>
                <h1 className='text-2xl font-bold'>Your first location</h1>
                <p className='text-sm text-muted-foreground'>
                  Add your first branch under{' '}
                  <span className='font-medium text-foreground'>
                    {businessName}
                  </span>
                  . You can add more later.
                </p>
              </div>

              <form
                onSubmit={branchForm.handleSubmit(handleBranchSubmit)}
                className='space-y-4'
              >
                <div className='space-y-2'>
                  <Label htmlFor='branch-name'>Branch name</Label>
                  <Input
                    id='branch-name'
                    placeholder='e.g. Main Branch, Downtown, Orchard Rd'
                    {...branchForm.register('name')}
                  />
                  {branchForm.formState.errors.name && (
                    <p className='text-xs text-destructive'>
                      {branchForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='address'>
                    Address{' '}
                    <span className='text-muted-foreground'>(optional)</span>
                  </Label>
                  <Input
                    id='address'
                    placeholder='e.g. 123 Coffee St, Downtown'
                    {...branchForm.register('address')}
                  />
                </div>

                <div className='grid grid-cols-2 gap-3'>
                  <div className='space-y-2'>
                    <Label>Currency</Label>
                    <Select
                      defaultValue='USD'
                      onValueChange={(v) => branchForm.setValue('currency', v)}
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

                  <div className='space-y-2'>
                    <Label>Timezone</Label>
                    <Select
                      defaultValue='Asia/Singapore'
                      onValueChange={(v) => branchForm.setValue('timezone', v)}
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

                <Button
                  type='submit'
                  className='w-full'
                  disabled={createBranchMutation.isPending}
                >
                  {createBranchMutation.isPending ? (
                    <>
                      <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                      Creating...
                    </>
                  ) : (
                    'Continue →'
                  )}
                </Button>
              </form>
            </div>
          )}

          {/* Step 3 — Branding */}
          {step === 3 && (
            <div className='space-y-6'>
              <div className='text-center space-y-1'>
                <h1 className='text-2xl font-bold'>Pick your brand color</h1>
                <p className='text-sm text-muted-foreground'>
                  This color appears on your customer-facing menu. You can
                  change it anytime.
                </p>
              </div>

              <div className='space-y-4'>
                <div className='grid grid-cols-4 gap-3'>
                  {THEME_COLORS.map((color) => (
                    <button
                      key={color}
                      type='button'
                      onClick={() => branchForm.setValue('theme_color', color)}
                      className={cn(
                        'h-12 rounded-xl transition-all border-2',
                        branchForm.watch('theme_color') === color
                          ? 'border-foreground scale-105 shadow-md'
                          : 'border-transparent',
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>

                <div className='space-y-2'>
                  <Label>Or enter a custom hex color</Label>
                  <div className='flex gap-2 items-center'>
                    <div
                      className='w-9 h-9 rounded-lg border shrink-0'
                      style={{
                        backgroundColor: branchForm.watch('theme_color'),
                      }}
                    />
                    <Input
                      placeholder='#7C3AED'
                      {...branchForm.register('theme_color')}
                    />
                  </div>
                </div>

                <div
                  className='rounded-xl p-4 text-white text-sm font-medium text-center'
                  style={{ backgroundColor: branchForm.watch('theme_color') }}
                >
                  Preview — Your menu header
                </div>

                <Button
                  className='w-full'
                  disabled={finishMutation.isPending}
                  onClick={() => finishMutation.mutate()}
                >
                  {finishMutation.isPending ? (
                    <>
                      <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                      Setting up your account...
                    </>
                  ) : (
                    "Let's go! 🚀"
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
