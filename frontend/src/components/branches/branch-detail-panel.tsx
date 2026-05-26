'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  X,
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock,
  Eye,
  Users,
  Calendar,
  QrCode,
  Palette,
  Hash,
  DollarSign,
  ArrowRight,
  Upload,
  Trophy,
  Activity,
  Lock,
} from 'lucide-react';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import {
  useUpdateBranch,
  useUpdateBranchSlug,
  useUploadBranchLogo,
} from '@/hooks/use-businesses';
import { CURRENCIES, TIMEZONES } from '@/lib/constants';
import type { Branch } from '@/types/api';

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

interface BranchDetailPanelProps {
  branch: Branch;
  onClose: () => void;
}

export function BranchDetailPanel({ branch, onClose }: BranchDetailPanelProps) {
  const { data: analytics } = useBranchAnalytics(branch.id);

  // Mutations — businessId comes off the branch row, so the panel doesn't need
  // a separate prop for it.
  const updateBranchMut = useUpdateBranch(branch.business_id);
  const updateSlugMut = useUpdateBranchSlug(branch.business_id);

  // is_active is a live toggle — save on change, with optimistic local state
  // and rollback on error (refetch corrects either way).
  //
  // Disabling a branch makes the public menu return 404 to anyone scanning
  // the QR (see backend `public.py`), so we gate that direction behind an
  // AlertDialog. Re-enabling stays one-click.
  const [isActive, setIsActive] = useState(branch.is_active);
  const [confirmDisableOpen, setConfirmDisableOpen] = useState(false);

  useEffect(() => {
    setIsActive(branch.is_active);
  }, [branch.is_active]);

  function persistActive(checked: boolean) {
    setIsActive(checked);
    updateBranchMut.mutate(
      { branchId: branch.id, payload: { is_active: checked } },
      { onError: () => setIsActive(!checked) },
    );
  }

  function handleToggleActive(checked: boolean) {
    if (!checked) {
      // Going Active → Inactive: confirm before applying. Switch stays in
      // its current position because we don't update `isActive` here.
      setConfirmDisableOpen(true);
      return;
    }
    // Going Inactive → Active: low-stakes, apply immediately.
    persistActive(true);
  }

  function handleConfirmDisable() {
    setConfirmDisableOpen(false);
    persistActive(false);
  }

  // ── Logo state (deferred upload — file is only sent to Cloudinary on save) ──
  const [logoUrl, setLogoUrl] = useState<string | null>(branch.logo_url);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadLogoMut = useUploadBranchLogo(branch.business_id);

  // Reset logo state when the branch row changes — either because a different
  // branch was selected (`branch.id` flips) or because the cache pushed a new
  // logo URL after a successful upload (`branch.logo_url` flips). Notably we
  // don't reset on every prop reference change, so unrelated edits to other
  // branch fields don't blow away a pending logo selection.
  useEffect(() => {
    setLogoUrl(branch.logo_url);
    setLogoFile(null);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [branch.id, branch.logo_url]);

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Show local preview immediately — no upload yet
    if (localPreview) URL.revokeObjectURL(localPreview);
    setLocalPreview(URL.createObjectURL(file));
    setLogoFile(file);
    setLogoUrl(null); // clear any existing remote URL
  }

  function handleRemoveLogo() {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setLocalPreview(null);
    setLogoFile(null);
    setLogoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const displayLogo = localPreview || logoUrl;
  const hasPendingLogoChange =
    logoFile !== null || logoUrl !== branch.logo_url;
  const isSavingLogo = uploadLogoMut.isPending || updateBranchMut.isPending;

  async function handleSaveLogo() {
    try {
      if (logoFile) {
        // New file picked → upload to Cloudinary via backend
        await uploadLogoMut.mutateAsync({
          branchId: branch.id,
          file: logoFile,
        });
      } else if (branch.logo_url !== null && logoUrl === null) {
        // Existing logo cleared → PATCH branch with logo_url: null
        await updateBranchMut.mutateAsync({
          branchId: branch.id,
          payload: { logo_url: null },
        });
      }
      // On success, the cache update (setQueryData) flips `branch.logo_url`,
      // which fires the reset effect above and clears local pending state.
    } catch {
      // Toast already surfaced by the mutation's onError. Local state stays
      // intact so the user can retry.
    }
  }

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
    const dirty = form.formState.dirtyFields;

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
    <div className='flex flex-col h-full min-h-0'>
      {/* ── Panel Header ── */}
      <div className='flex items-center justify-between px-5 py-3.5 border-b shrink-0'>
        <div className='flex items-center gap-2 min-w-0'>
          <div
            className='w-2.5 h-2.5 rounded-full shrink-0'
            style={{ backgroundColor: branch.theme_color }}
          />
          <h3 className='text-sm font-semibold truncate'>{branch.name}</h3>
          <Badge
            variant={isActive ? 'default' : 'secondary'}
            className='text-[10px] shrink-0'
          >
            {isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <button
          onClick={onClose}
          className='text-muted-foreground hover:text-foreground transition-colors shrink-0 p-1 -m-1'
          aria-label='Close panel'
        >
          <X className='w-4 h-4' />
        </button>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────
          Mirrors the ItemEditor pattern: a simple flex wrapper holds
          the scroll container, and the Tabs render inside without
          having to be the flex container themselves. Avoids the brittle
          `<Tabs flex-1 flex flex-col min-h-0>` chain that can let dense
          content push the panel header off-screen on mobile sheets. */}
      <div className='flex-1 overflow-y-auto min-h-0'>
        <Tabs defaultValue='overview'>
          <TabsList className='w-full rounded-none border-b h-10 bg-transparent sticky top-0 z-10 bg-popover'>
            <TabsTrigger value='overview' className='text-xs flex-1'>
              Overview
            </TabsTrigger>
            <TabsTrigger value='settings' className='text-xs flex-1'>
              Settings
            </TabsTrigger>
          </TabsList>

          {/* ════ Overview Tab ════ */}
          <TabsContent value='overview' className='mt-0'>
          {/* ── Branch Logo (deferred upload — uploads to Cloudinary on save) ── */}
          <div className='px-5 pt-4 pb-2 space-y-2'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>Branch Logo</Label>
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-7 text-[11px] px-2.5'
                disabled={!hasPendingLogoChange || isSavingLogo}
                onClick={handleSaveLogo}
              >
                {isSavingLogo && (
                  <Loader2 className='w-3 h-3 animate-spin mr-1' />
                )}
                Save
              </Button>
            </div>
            <div
              className='relative w-full h-44 rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden bg-muted/20'
              onClick={() => fileInputRef.current?.click()}
            >
              {displayLogo ? (
                <>
                  <Image
                    fill
                    src={displayLogo}
                    alt={branch.name}
                    className='object-cover'
                    sizes='(max-width: 1024px) 100vw, 384px'
                  />
                  <div className='absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center'>
                    <Upload className='w-5 h-5 text-white' />
                  </div>
                </>
              ) : (
                <div className='text-center'>
                  <Upload className='w-6 h-6 text-muted-foreground mx-auto mb-1' />
                  <p className='text-xs text-muted-foreground'>
                    Click to upload
                  </p>
                  <p className='text-xs text-muted-foreground/60'>
                    JPG, PNG up to 5MB
                  </p>
                </div>
              )}
            </div>
            {displayLogo && (
              <button
                type='button'
                onClick={handleRemoveLogo}
                className='text-xs text-destructive hover:underline'
              >
                Remove logo
              </button>
            )}
            <input
              ref={fileInputRef}
              type='file'
              accept='image/*'
              className='hidden'
              onChange={handleLogoChange}
            />
          </div>

          <div className='p-5 space-y-5'>
            {/* Info rows */}
            <div className='space-y-3'>
              <InfoRow
                icon={<MapPin className='w-3.5 h-3.5' />}
                label='Address'
                value={branch.address}
              />
              <InfoRow
                icon={<Phone className='w-3.5 h-3.5' />}
                label='Phone'
                value={branch.phone}
              />
              <InfoRow
                icon={<Mail className='w-3.5 h-3.5' />}
                label='Email'
                value={branch.email}
              />
              <InfoRow
                icon={<Globe className='w-3.5 h-3.5' />}
                label='Website'
                value={branch.website}
                isLink
              />
              <InfoRow
                icon={<Clock className='w-3.5 h-3.5' />}
                label='Timezone'
                value={branch.timezone}
              />

              {/* Status — read-only display (toggle lives in Settings tab) */}
              <div className='flex items-start gap-3'>
                <div className='w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground shrink-0 mt-0.5'>
                  <Activity className='w-3.5 h-3.5' />
                </div>
                <div className='flex-1'>
                  <p className='text-[10px] text-muted-foreground uppercase tracking-wide'>
                    Status
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      isActive ? 'text-green-500' : 'text-red-500'
                    }`}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </p>
                </div>
              </div>

              <InfoRow
                icon={<Calendar className='w-3.5 h-3.5' />}
                label='Created At'
                value={
                  new Date(branch.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }) +
                  ' • ' +
                  new Date(branch.created_at).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })
                }
              />
            </div>

            <Separator />

            {/* Branch Performance — bento grid */}
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <h4 className='text-xs font-semibold'>Branch Performance</h4>
                <span className='text-[10px] text-muted-foreground'>
                  Last 30 Days
                </span>
              </div>
              <div className='grid grid-cols-2 gap-3'>
                <StatBox
                  icon={<Eye className='w-3.5 h-3.5 text-muted-foreground' />}
                  label='Total Scans'
                  value={(analytics?.total_scans ?? 0).toLocaleString()}
                />
                <StatBox
                  icon={<Users className='w-3.5 h-3.5 text-muted-foreground' />}
                  label='Unique Visitors'
                  value={(analytics?.unique_visitors ?? 0).toLocaleString()}
                />

                {/* Top Item — wide hero card spanning both columns */}
                <div className='col-span-2 rounded-lg bg-muted/50 p-3 space-y-1'>
                  <div className='flex items-center gap-1.5'>
                    <Trophy className='w-3.5 h-3.5 text-muted-foreground' />
                    <span className='text-[10px] text-muted-foreground'>
                      Top Item
                    </span>
                  </div>
                  {analytics?.top_items && analytics.top_items.length > 0 ? (
                    <div className='flex items-baseline justify-between gap-2'>
                      <p className='text-base font-bold leading-tight truncate'>
                        {analytics.top_items[0].item_name}
                      </p>
                      <p className='text-xs text-muted-foreground shrink-0'>
                        {analytics.top_items[0].view_count.toLocaleString()}{' '}
                        views
                      </p>
                    </div>
                  ) : (
                    <p className='text-base font-bold leading-tight text-muted-foreground'>
                      —
                    </p>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* QR Code link */}
            <div className='flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3'>
              <div className='flex items-center gap-2.5'>
                <div className='w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center'>
                  <QrCode className='w-4 h-4 text-primary' />
                </div>
                <div>
                  <p className='text-xs font-medium'>QR Code</p>
                  <p className='text-[10px] text-muted-foreground'>
                    Main menu QR for this branch
                  </p>
                </div>
              </div>
              <Button
                variant='outline'
                size='sm'
                className='h-7 text-xs'
                asChild
              >
                <a href='/qr-codes'>
                  View QR
                  <ArrowRight className='w-3 h-3 ml-1' />
                </a>
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* ════ Settings Tab ════ */}
          <TabsContent
            value='settings'
            className='p-5 space-y-4 mt-0'
          >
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
            {form.formState.errors.name && (
              <p className='text-[10px] text-destructive'>
                {form.formState.errors.name.message}
              </p>
            )}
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
            {form.formState.errors.slug && (
              <p className='text-[10px] text-destructive'>
                {form.formState.errors.slug.message}
              </p>
            )}
            <p className='text-[10px] text-muted-foreground'>
              {branch.slug_locked
                ? 'Slug is locked because the QR has been downloaded.'
                : 'Lowercase letters, numbers, and hyphens. Locks after first QR download.'}
            </p>
          </div>

          {/* Theme color — text + native picker + swatch */}
          <div className='space-y-1.5'>
            <Label className='text-xs flex items-center gap-1.5'>
              <Palette className='w-3 h-3' />
              Theme Color
            </Label>
            <div className='flex items-center gap-2'>
              <input
                type='color'
                value={form.watch('theme_color')}
                onChange={(e) =>
                  form.setValue('theme_color', e.target.value.toUpperCase(), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className='w-8 h-8 rounded-lg border shrink-0 cursor-pointer bg-transparent p-0'
                aria-label='Pick theme color'
              />
              <Input
                {...form.register('theme_color')}
                className='h-8 text-xs font-mono uppercase'
                placeholder='#FF5733'
              />
            </div>
            {form.formState.errors.theme_color && (
              <p className='text-[10px] text-destructive'>
                {form.formState.errors.theme_color.message}
              </p>
            )}
          </div>

          <Separator />

          {/* ── Section: Localization ── */}
          <div className='space-y-1'>
            <p className='text-xs font-semibold'>Localization</p>
            <p className='text-[10px] text-muted-foreground'>
              Currency and timezone for prices and operating hours.
            </p>
          </div>

          <div className='grid grid-cols-2 gap-3'>
            <div className='space-y-1.5'>
              <Label className='text-xs flex items-center gap-1.5'>
                <DollarSign className='w-3 h-3' />
                Currency
              </Label>
              <Select
                value={form.watch('currency')}
                onValueChange={(v) =>
                  form.setValue('currency', v, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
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
              {form.formState.errors.currency && (
                <p className='text-[10px] text-destructive'>
                  {form.formState.errors.currency.message}
                </p>
              )}
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs flex items-center gap-1.5'>
                <Clock className='w-3 h-3' />
                Timezone
              </Label>
              <Select
                value={form.watch('timezone')}
                onValueChange={(v) =>
                  form.setValue('timezone', v, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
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
              {form.formState.errors.timezone && (
                <p className='text-[10px] text-destructive'>
                  {form.formState.errors.timezone.message}
                </p>
              )}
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
            {form.formState.errors.email && (
              <p className='text-[10px] text-destructive'>
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          {/* Save / Reset */}
          <div className='flex items-center gap-2 pt-1'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='text-xs h-8'
              onClick={() => form.reset()}
              disabled={!form.formState.isDirty || isSavingSettings}
            >
              Reset
            </Button>
            <Button
              type='button'
              size='sm'
              className='flex-1 text-xs h-8'
              disabled={!form.formState.isDirty || isSavingSettings}
              onClick={form.handleSubmit(handleSettingsSubmit)}
            >
              {isSavingSettings && (
                <Loader2 className='w-3.5 h-3.5 animate-spin mr-1.5' />
              )}
              Save Changes
            </Button>
          </div>

          <Separator />

          {/* Status toggle — saves immediately on change */}
          <div className='flex items-start justify-between gap-3'>
            <div className='min-w-0'>
              <p className='text-xs font-medium'>Branch Status</p>
              <p className='text-[10px] text-muted-foreground mt-0.5 leading-relaxed'>
                When disabled, customers scanning the QR will see{' '}
                <span className='font-medium'>&ldquo;Menu not found&rdquo;</span>
                {' '}until you re-enable it. Existing menu data and analytics
                are preserved.
              </p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={handleToggleActive}
              disabled={updateBranchMut.isPending}
              className='shrink-0 mt-0.5'
            />
          </div>
        </TabsContent>
        </Tabs>
      </div>

      {/* Confirmation when disabling — public menu will 404 for customers */}
      <AlertDialog
        open={confirmDisableOpen}
        onOpenChange={setConfirmDisableOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable this branch?</AlertDialogTitle>
            <AlertDialogDescription>
              Customers scanning the QR for{' '}
              <strong>{branch.name}</strong> will see &ldquo;Menu not
              found&rdquo; until you re-enable it. Your menu data, analytics
              and QR code are preserved — this only takes the public menu
              offline.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
              onClick={handleConfirmDisable}
            >
              Disable Branch
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── Subcomponents ────────────────────────────────────────────────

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

function InfoRow({
  icon,
  label,
  value,
  isLink,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null | undefined;
  isLink?: boolean;
}) {
  return (
    <div className='flex items-start gap-3'>
      <div className='w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground shrink-0 mt-0.5'>
        {icon}
      </div>
      <div className='min-w-0 flex-1'>
        <p className='text-[10px] text-muted-foreground uppercase tracking-wide'>
          {label}
        </p>
        {value ? (
          isLink ? (
            <a
              href={value.startsWith('http') ? value : `https://${value}`}
              target='_blank'
              rel='noopener noreferrer'
              className='text-xs text-primary hover:underline break-all'
            >
              {value}
            </a>
          ) : (
            <p className='text-xs break-all'>{value}</p>
          )
        ) : (
          <p className='text-xs text-muted-foreground italic'>Not set</p>
        )}
      </div>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className='rounded-lg bg-muted/50 p-3 space-y-1'>
      <div className='flex items-center gap-1.5'>
        {icon}
        <span className='text-[10px] text-muted-foreground'>{label}</span>
      </div>
      <p className='text-xl font-bold leading-none'>{value}</p>
    </div>
  );
}
