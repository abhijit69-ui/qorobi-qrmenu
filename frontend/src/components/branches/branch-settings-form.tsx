'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Controller,
  useForm,
  useFormState,
  type Control,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Clock,
  DollarSign,
  Hash,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Palette,
  Phone,
  ShoppingBag,
  ChefHat,
  Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useUpdateBranch, useUpdateBranchSlug } from '@/hooks/use-businesses';
import { CURRENCIES, TIMEZONES } from '@/lib/constants';
import type { Branch } from '@/types/api';
import api from '@/lib/axios';
import { toast } from 'sonner';

// ─── Settings form schema ────────────────────────────────────────
// Mirrors backend `BranchUpdate` validation (theme_color hex, currency 3-letter
// ISO, slug regex). Slug is part of the form so RHF can track its dirty state,
// but it's submitted via its own endpoint (`updateBranchSlug`).

const settingsSchema = z.object({
  name: z.string().min(1, 'Required').max(255),
  slug: z
    .string()
    .min(3, 'Must be 3-64 characters')
    .max(64, 'Must be 3-64 characters')
    // Mirrors backend `branch_service.update_slug` regex exactly:
    //   first + last char: lowercase alphanumeric (no leading/trailing hyphen)
    //   middle: lowercase alphanumeric + hyphens, length 1–62
    //   total length: 3–64
    .regex(
      /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/,
      'Lowercase letters, numbers and hyphens only. Cannot start or end with a hyphen.',
    ),
  theme_color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a hex color like #FF5733'),
  currency: z.string().length(3, 'ISO 3-letter code (e.g. USD)'),
  timezone: z.string().min(1, 'Required'),
  address: z.string(),
  phone: z.string(),
  email: z
    .string()
    .refine((v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), {
      message: 'Invalid email',
    }),
});

type SettingsForm = z.infer<typeof settingsSchema>;

interface BranchSettingsFormProps {
  branch: Branch;
  /** Optimistic active state from the orchestrator. */
  isActive: boolean;
  onToggleActive: (checked: boolean) => void;
  isTogglingActive: boolean;
  /** Whether the current plan includes ordering (Growth/Pro). */
  hasOrdering: boolean;
}

export function BranchSettingsForm({
  branch,
  isActive,
  onToggleActive,
  isTogglingActive,
  hasOrdering,
}: BranchSettingsFormProps) {
  const updateBranchMut = useUpdateBranch(branch.business_id);
  const updateSlugMut = useUpdateBranchSlug(branch.business_id);
  const updateOrderingMut = useUpdateBranch(branch.business_id);
  const [kitchenPin, setKitchenPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinSet, setPinSet] = useState(branch.kitchen_pin_set);

  // ── Settings form (react-hook-form + zod) ────────────────────
  const form = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: branch.name,
      slug: branch.slug,
      theme_color: branch.theme_color,
      currency: branch.currency,
      timezone: branch.timezone,
      address: branch.address ?? '',
      phone: branch.phone ?? '',
      email: branch.email ?? '',
    },
  });

  // Subscribe to dirtyFields so the Proxy tracks it and the submit handler
  // can read accurate dirty state. Without this read during render, RHF's
  // Proxy never activates tracking for `dirtyFields` and the submit handler
  // sees an empty object — causing "Save Changes" to silently no-op.
  const { dirtyFields } = form.formState;

  // Reset the form whenever the underlying branch row changes (after refetch
  // following a successful save, or when the user selects a different branch).
  useEffect(() => {
    form.reset({
      name: branch.name,
      slug: branch.slug,
      theme_color: branch.theme_color,
      currency: branch.currency,
      timezone: branch.timezone,
      address: branch.address ?? '',
      phone: branch.phone ?? '',
      email: branch.email ?? '',
    });
  }, [branch, form]);

  async function handleSettingsSubmit(values: SettingsForm) {
    const dirty = dirtyFields;

    // Slug — separate endpoint, only when not locked
    if (
      dirty.slug &&
      !branch.slug_locked &&
      values.slug.toLowerCase() !== branch.slug
    ) {
      try {
        await updateSlugMut.mutateAsync({
          branchId: branch.id,
          newSlug: values.slug.toLowerCase(),
        });
      } catch {
        // Toast handled in hook; bail without sending the rest so the user
        // can fix the slug error before retrying.
        return;
      }
    }

    // Everything else — only send dirty fields. Empty strings become null
    // so the backend can clear the value.
    const payload: Parameters<typeof updateBranchMut.mutate>[0]['payload'] = {};
    if (dirty.name) payload.name = values.name.trim();
    if (dirty.theme_color) payload.theme_color = values.theme_color;
    if (dirty.currency) payload.currency = values.currency.toUpperCase();
    if (dirty.timezone) payload.timezone = values.timezone.trim();
    if (dirty.address) payload.address = values.address.trim() || null;
    if (dirty.phone) payload.phone = values.phone.trim() || null;
    if (dirty.email) payload.email = values.email.trim() || null;

    if (Object.keys(payload).length > 0) {
      await updateBranchMut.mutateAsync({ branchId: branch.id, payload });
    }
  }

  const isSavingSettings = updateBranchMut.isPending || updateSlugMut.isPending;

  // Merge the branch's current value into the dropdown options so any value
  // that's not in our curated list (legacy DB rows, post-MVP additions)
  // still renders as a selectable option instead of looking empty.
  const currencyOptions = useMemo(
    () => mergeOption(CURRENCIES, branch.currency),
    [branch.currency],
  );
  const timezoneOptions = useMemo(
    () => mergeOption(TIMEZONES, branch.timezone),
    [branch.timezone],
  );

  return (
    <>
      {/* ── Section: Identity ── */}
      <div className='space-y-1'>
        <p className='text-xs font-semibold'>Identity</p>
        <p className='text-[10px] text-muted-foreground'>
          Branch name, public slug and theme color.
        </p>
      </div>

      {/* Name */}
      <div className='space-y-1.5'>
        <Label className='text-xs flex items-center gap-1.5'>
          <Hash className='w-3 h-3' />
          Branch Name
        </Label>
        <Input
          {...form.register('name')}
          className='h-8 text-xs'
          placeholder='e.g. Orchard Road'
        />
        <FormError control={form.control} name='name' />
      </div>

      {/* Slug — conditional on slug_locked */}
      <div className='space-y-1.5'>
        <Label className='text-xs flex items-center gap-1.5'>
          {branch.slug_locked ? (
            <Lock className='w-3 h-3' />
          ) : (
            <Hash className='w-3 h-3' />
          )}
          Slug
        </Label>
        <Input
          {...form.register('slug')}
          className='h-8 text-xs font-mono lowercase'
          readOnly={branch.slug_locked}
          placeholder='e.g. brew-house-orchard'
        />
        <FormError control={form.control} name='slug' />
        <p className='text-[10px] text-muted-foreground'>
          {branch.slug_locked
            ? 'Slug is locked because the QR has been downloaded.'
            : 'Lowercase letters, numbers, and hyphens. Locks after first QR download.'}
        </p>
      </div>

      {/* Theme color — text + native picker + swatch.
          Wrapped in a Controller so only this field re-renders on input
          changes (instead of the whole form via `form.watch`). */}
      <div className='space-y-1.5'>
        <Label className='text-xs flex items-center gap-1.5'>
          <Palette className='w-3 h-3' />
          Theme Color
        </Label>
        <Controller
          control={form.control}
          name='theme_color'
          render={({ field, fieldState }) => (
            <>
              <div className='flex items-center gap-2'>
                <input
                  type='color'
                  value={field.value}
                  onChange={(e) =>
                    field.onChange(e.target.value.toUpperCase())
                  }
                  onBlur={field.onBlur}
                  className='w-8 h-8 rounded-lg border shrink-0 cursor-pointer bg-transparent p-0'
                  aria-label='Pick theme color'
                />
                <Input
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  className='h-8 text-xs font-mono uppercase'
                  placeholder='#FF5733'
                />
              </div>
              {fieldState.error && (
                <p className='text-[10px] text-destructive'>
                  {fieldState.error.message}
                </p>
              )}
            </>
          )}
        />
      </div>

      <Separator />

      {/* ── Section: Localization ── */}
      <div className='space-y-1'>
        <p className='text-xs font-semibold'>Localization</p>
        <p className='text-[10px] text-muted-foreground'>
          Currency and timezone for prices and operating hours.
        </p>
      </div>

      <div className='grid grid-cols-2 lg:grid-cols-1 gap-3'>
        <div className='space-y-1.5'>
          <Label className='text-xs flex items-center gap-1.5'>
            <DollarSign className='w-3 h-3' />
            Currency
          </Label>
          <Controller
            control={form.control}
            name='currency'
            render={({ field, fieldState }) => (
              <>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className='h-8 text-xs'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currencyOptions.map((c) => (
                      <SelectItem
                        key={c.value}
                        value={c.value}
                        className='text-xs'
                      >
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error && (
                  <p className='text-[10px] text-destructive'>
                    {fieldState.error.message}
                  </p>
                )}
              </>
            )}
          />
        </div>
        <div className='space-y-1.5'>
          <Label className='text-xs flex items-center gap-1.5'>
            <Clock className='w-3 h-3' />
            Timezone
          </Label>
          <Controller
            control={form.control}
            name='timezone'
            render={({ field, fieldState }) => (
              <>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className='h-8 text-xs'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezoneOptions.map((t) => (
                      <SelectItem
                        key={t.value}
                        value={t.value}
                        className='text-xs'
                      >
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error && (
                  <p className='text-[10px] text-destructive'>
                    {fieldState.error.message}
                  </p>
                )}
              </>
            )}
          />
        </div>
      </div>

      <Separator />

      {/* ── Section: Contact & Location ── */}
      <div className='space-y-1'>
        <p className='text-xs font-semibold'>Contact &amp; Location</p>
        <p className='text-[10px] text-muted-foreground'>
          Update your branch address, phone and email.
        </p>
      </div>

      <div className='space-y-1.5'>
        <Label className='text-xs flex items-center gap-1.5'>
          <MapPin className='w-3 h-3' />
          Address
        </Label>
        <Input
          {...form.register('address')}
          placeholder='123 Main St, City, State'
          className='h-8 text-xs'
        />
      </div>

      <div className='space-y-1.5'>
        <Label className='text-xs flex items-center gap-1.5'>
          <Phone className='w-3 h-3' />
          Phone
        </Label>
        <Input
          {...form.register('phone')}
          placeholder='+1 (555) 000-0000'
          className='h-8 text-xs'
          type='tel'
        />
      </div>

      <div className='space-y-1.5'>
        <Label className='text-xs flex items-center gap-1.5'>
          <Mail className='w-3 h-3' />
          Email
        </Label>
        <Input
          {...form.register('email')}
          placeholder='branch@yourbusiness.com'
          className='h-8 text-xs'
          type='email'
        />
        <FormError control={form.control} name='email' />
      </div>

      {/* Save / Reset — extracted so the `isDirty` subscription doesn't
          re-render the whole form on every keystroke. */}
      <SettingsSaveButtons
        control={form.control}
        isSavingSettings={isSavingSettings}
        onSubmit={form.handleSubmit(handleSettingsSubmit)}
        onReset={() => form.reset()}
      />

      <Separator />

      {/* Status toggle — saves immediately on change.
          Confirmation dialog + optimistic state are owned by the panel
          orchestrator; this just reports the requested value. */}
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <p className='text-xs font-medium'>Branch Status</p>
          <p className='text-[10px] text-muted-foreground mt-0.5 leading-relaxed'>
            When disabled, customers scanning the QR will see{' '}
            <span className='font-medium'>&ldquo;Menu not found&rdquo;</span>{' '}
            until you re-enable it. Existing menu data and analytics are
            preserved.
          </p>
        </div>
        <Switch
          checked={isActive}
          onCheckedChange={onToggleActive}
          disabled={isTogglingActive}
          className='shrink-0 mt-0.5'
        />
      </div>

      <Separator />

      {/* ── Section: Ordering ── */}
      <div className='space-y-1'>
        <p className='text-xs font-semibold flex items-center gap-1.5'>
          <ShoppingBag className='w-3 h-3' />
          Ordering
          {!hasOrdering && (
            <span className='inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full'>
              <Crown className='w-2.5 h-2.5' />Growth+
            </span>
          )}
        </p>
        <p className='text-[10px] text-muted-foreground'>
          Allow customers to place orders from the public menu.
        </p>
      </div>

      {!hasOrdering ? (
        <div className='rounded-xl border border-dashed border-amber-200 bg-amber-50/50 px-3 py-3 text-[11px] text-amber-700'>
          Upgrade to Growth or Pro to enable the ordering system.
        </div>
      ) : (
        <>
          <div className='flex items-start justify-between gap-3'>
            <div className='min-w-0'>
              <p className='text-xs font-medium'>Enable Ordering</p>
              <p className='text-[10px] text-muted-foreground mt-0.5 leading-relaxed'>
                When enabled, customers see an Add to Cart button on the public menu.
              </p>
            </div>
            <Switch
              checked={branch.ordering_enabled}
              onCheckedChange={async (checked) => {
                await updateOrderingMut.mutateAsync({
                  branchId: branch.id,
                  payload: { ordering_enabled: checked },
                });
              }}
              disabled={updateOrderingMut.isPending}
              className='shrink-0 mt-0.5'
            />
          </div>

          <div className='space-y-1.5'>
            <Label className='text-xs flex items-center gap-1.5'>
              <ChefHat className='w-3 h-3' />
              Kitchen Display PIN
            </Label>
            <div className='flex gap-2'>
              <Input
                type='password'
                inputMode='numeric'
                maxLength={4}
                value={kitchenPin}
                onChange={(e) => setKitchenPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder='4-digit PIN'
                className='h-8 text-xs w-28 tracking-widest'
              />
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-8 text-xs'
                disabled={kitchenPin.length !== 4 || savingPin}
                onClick={async () => {
                  setSavingPin(true);
                  try {
                    await api.put(`/branches/${branch.id}/kitchen-pin`, { pin: kitchenPin });
                    setKitchenPin('');
                    setPinSet(true);
                    toast.success('Kitchen PIN updated');
                  } catch {
                    toast.error('Failed to update PIN');
                  } finally {
                    setSavingPin(false);
                  }
                }}
              >
                {savingPin ? <Loader2 className='w-3 h-3 animate-spin' /> : 'Set PIN'}
              </Button>
            </div>
            <p className='text-[10px] text-muted-foreground'>
              Share this PIN with kitchen staff to access the kitchen display.
            </p>
            {pinSet && (
              <a
                href={`/kitchen/${branch.slug}`}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-1.5 h-7 px-3 rounded-md border border-border bg-muted text-xs font-medium text-foreground hover:bg-muted/80 transition-colors'
              >
                View Kitchen →
              </a>
            )}
          </div>
        </>
      )}
    </>
  );
}

// ─── Helpers (form-private) ───────────────────────────────────────

/**
 * Save / Reset row, isolated so the `isDirty` subscription via
 * `useFormState` only re-renders this small subtree on the dirty edge —
 * not the entire form on every keystroke.
 */
function SettingsSaveButtons({
  control,
  isSavingSettings,
  onSubmit,
  onReset,
}: {
  control: Control<SettingsForm>;
  isSavingSettings: boolean;
  onSubmit: () => void;
  onReset: () => void;
}) {
  const { isDirty } = useFormState({ control });
  const disabled = !isDirty || isSavingSettings;

  return (
    <div className='flex items-center gap-2 pt-1'>
      <Button
        type='button'
        variant='outline'
        size='sm'
        className='text-xs h-8'
        onClick={onReset}
        disabled={disabled}
      >
        Reset
      </Button>
      <Button
        type='button'
        size='sm'
        className='flex-1 text-xs h-8'
        disabled={disabled}
        onClick={onSubmit}
      >
        {isSavingSettings && (
          <Loader2 className='w-3.5 h-3.5 animate-spin mr-1.5' />
        )}
        Save Changes
      </Button>
    </div>
  );
}

/**
 * One field's validation error, scoped via `useFormState({ control, name })`
 * so transitions in this field's error state don't re-render the whole form.
 * Returns the same markup as the previous inline checks.
 */
function FormError({
  control,
  name,
}: {
  control: Control<SettingsForm>;
  name: keyof SettingsForm;
}) {
  const { errors } = useFormState({ control, name });
  const message = errors[name]?.message;
  if (!message) return null;
  return <p className='text-[10px] text-destructive'>{message}</p>;
}

/**
 * Build a Select-options list that includes the current value even if it's
 * not in our curated constants list. Keeps the read-out honest for legacy
 * branches without forcing the user to immediately pick a "valid" value.
 */
function mergeOption(
  options: ReadonlyArray<{ value: string; label: string }>,
  current: string,
): { value: string; label: string }[] {
  if (!current || options.some((o) => o.value === current)) {
    return options.map((o) => ({ value: o.value, label: o.label }));
  }
  return [{ value: current, label: current }, ...options];
}
