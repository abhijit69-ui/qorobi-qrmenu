'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Loader2,
  Upload,
  X,
  Clock,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import type { MenuItem, Category } from '@/types/api';
import { SUPPORTED_LANGUAGES } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import Image from 'next/image';

// ─── Helpers for setValueAs ───────────────────────────────────────

const toNumber = (v: unknown): number => {
  const n = parseFloat(String(v));
  return isNaN(n) ? 0 : n;
};

const toNumOrNull = (v: unknown): number | null => {
  if (v === '' || v === null || v === undefined) return null;
  const n = parseInt(String(v), 10);
  return isNaN(n) ? null : n;
};

// ─── Schema ───────────────────────────────────────────────────────
// z.coerce.number() is broken in Zod v4 — it infers as `unknown`.
// Use z.number() (plain) and let RHF's setValueAs handle string→number
// conversion before Zod ever sees the value.

const itemSchema = z.object({
  name_en: z.string().min(1, 'English name is required'),
  name_th: z.string().optional(),
  name_id: z.string().optional(),
  name_ms: z.string().optional(),
  name_ar: z.string().optional(),
  name_vi: z.string().optional(),
  desc_en: z.string().optional(),
  desc_th: z.string().optional(),
  price: z.number().min(0, 'Price must be positive'),
  tax_percent: z.number().min(0).max(100),
  prep_time_min: z.number().int().min(0).nullable().optional(),
  is_available: z.boolean(),
  tags: z.array(z.string()),
});

type ItemForm = z.infer<typeof itemSchema>;

// ─── Wizard step config ───────────────────────────────────────────
// Controls the Next / Back / Save button flow in the editor footer.
// Each tab declares which fields must be valid before "Next" advances.

const TAB_ORDER = ['general', 'pricing', 'translations'] as const;
type TabKey = (typeof TAB_ORDER)[number];

const TAB_FIELDS: Record<TabKey, (keyof ItemForm)[]> = {
  general: ['name_en'],
  pricing: ['price', 'tax_percent'],
  translations: [], // all translation fields are optional
};

// ─── SaveItemData — explicit type so onSave never needs `as any` ──

export interface SaveItemData {
  name: Record<string, string>;
  description?: Record<string, string> | null;
  price: number;
  tax_percent: number;
  prep_time_min: number | null;
  is_available: boolean;
  tags: string[];
  image_url?: string | null;
  image_file?: File | null;
}

// ─── Props ────────────────────────────────────────────────────────

interface ItemEditorProps {
  item?: MenuItem | null;
  categories: Category[];
  selectedCategoryId: string;
  currency: string;
  isLoading?: boolean;
  onSave: (data: SaveItemData) => void;
  onDelete?: () => void;
  onClose: () => void;
}

// ─── Component ───────────────────────────────────────────────────

export function ItemEditor({
  item,
  isLoading,
  onSave,
  onDelete,
  onClose,
  currency,
}: ItemEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tagInput, setTagInput] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(
    item?.image_url ?? null,
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const form = useForm<ItemForm>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name_en: item?.name?.['en'] ?? '',
      name_th: item?.name?.['th'] ?? '',
      name_id: item?.name?.['id'] ?? '',
      name_ms: item?.name?.['ms'] ?? '',
      name_ar: item?.name?.['ar'] ?? '',
      name_vi: item?.name?.['vi'] ?? '',
      desc_en: item?.description?.['en'] ?? '',
      desc_th: item?.description?.['th'] ?? '',
      price: item?.price ?? 0,
      tax_percent: item?.tax_percent ?? 0,
      prep_time_min: item?.prep_time_min ?? null,
      is_available: item?.is_available ?? true,
      tags: item?.tags ?? [],
    },
  });

  useEffect(() => {
    if (item) {
      form.reset({
        name_en: item.name?.['en'] ?? '',
        name_th: item.name?.['th'] ?? '',
        name_id: item.name?.['id'] ?? '',
        name_ms: item.name?.['ms'] ?? '',
        name_ar: item.name?.['ar'] ?? '',
        name_vi: item.name?.['vi'] ?? '',
        desc_en: item.description?.['en'] ?? '',
        desc_th: item.description?.['th'] ?? '',
        price: item.price,
        tax_percent: item.tax_percent,
        prep_time_min: item.prep_time_min,
        is_available: item.is_available,
        tags: item.tags ?? [],
      });
      setImageUrl(item.image_url);
    }
  }, [item, form]);

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Show local preview immediately — no upload yet
    if (localPreview) URL.revokeObjectURL(localPreview);
    setLocalPreview(URL.createObjectURL(file));
    setImageFile(file);
    setImageUrl(null); // clear any existing remote URL
  }

  function handleRemoveImage() {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setLocalPreview(null);
    setImageFile(null);
    setImageUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const displayImage = localPreview || imageUrl;

  function handleAddTag() {
    const tag = tagInput.trim();
    if (!tag) return;
    const current = form.getValues('tags');
    if (!current.includes(tag)) {
      form.setValue('tags', [...current, tag]);
    }
    setTagInput('');
  }

  function handleRemoveTag(tag: string) {
    form.setValue(
      'tags',
      form.getValues('tags').filter((t) => t !== tag),
    );
  }

  function handleSubmit(data: ItemForm) {
    const name: Record<string, string> = { en: data.name_en };
    if (data.name_th) name.th = data.name_th;
    if (data.name_id) name.id = data.name_id;
    if (data.name_ms) name.ms = data.name_ms;
    if (data.name_ar) name.ar = data.name_ar;
    if (data.name_vi) name.vi = data.name_vi;

    const description: Record<string, string> | null = data.desc_en
      ? {
          en: data.desc_en,
          ...(data.desc_th ? { th: data.desc_th } : {}),
        }
      : null;

    onSave({
      name,
      description,
      price: data.price,
      tax_percent: data.tax_percent,
      prep_time_min: data.prep_time_min ?? null,
      is_available: data.is_available,
      tags: data.tags,
      image_url: imageUrl,
      image_file: imageFile,
    });
  }

  const tags = form.watch('tags');

  // ─── Wizard navigation ─────────────────────────────────────────
  const [currentTab, setCurrentTab] = useState<TabKey>('general');
  const currentIndex = TAB_ORDER.indexOf(currentTab);
  const isFirstTab = currentIndex === 0;
  const isLastTab = currentIndex === TAB_ORDER.length - 1;

  async function handleNext() {
    // Validate just the fields on the current tab. If they pass,
    // advance to the next tab. If not, RHF will display field errors
    // and the user stays on the current tab to fix them.
    const fields = TAB_FIELDS[currentTab];
    const valid = fields.length === 0 ? true : await form.trigger(fields);
    if (!valid) return;
    const next = TAB_ORDER[currentIndex + 1];
    if (next) setCurrentTab(next);
  }

  function handleBack() {
    const prev = TAB_ORDER[currentIndex - 1];
    if (prev) setCurrentTab(prev);
  }

  // If the user reaches the final Save and the whole-form validation
  // surfaces an error on a field that lives on an earlier tab, jump
  // them back to the first tab containing an error so they can see it.
  function handleSubmitInvalid(errors: FieldErrors<ItemForm>) {
    for (const tab of TAB_ORDER) {
      const tabErr = TAB_FIELDS[tab].some((f) => errors[f]);
      if (tabErr) {
        setCurrentTab(tab);
        return;
      }
    }
  }

  return (
    <div className='flex flex-col h-full'>
      {/* Header */}
      <div className='flex items-center justify-between px-4 py-3 border-b shrink-0'>
        <h3 className='text-sm font-semibold'>
          {item ? 'Edit Item' : 'Add Item'}
        </h3>
        <button
          onClick={onClose}
          className='hidden md:block text-muted-foreground hover:text-foreground transition-colors'
          aria-label='Close'
        >
          <X className='w-4 h-4' />
        </button>
      </div>

      {/* Content */}
      <div className='flex-1 overflow-y-auto'>
        <Tabs
          value={currentTab}
          onValueChange={(v) => setCurrentTab(v as TabKey)}
        >
          <TabsList className='w-full rounded-none border-b h-9 bg-transparent'>
            <TabsTrigger value='general' className='text-xs flex-1'>
              General
            </TabsTrigger>
            <TabsTrigger value='pricing' className='text-xs flex-1'>
              Pricing
            </TabsTrigger>
            <TabsTrigger value='translations' className='text-xs flex-1'>
              Translations
            </TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value='general' className='p-4 space-y-4 mt-0'>
            {/* Image upload */}
            <div className='space-y-2'>
              <Label className='text-xs'>Item Image</Label>
              <div
                className='relative w-full h-36 rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden'
                onClick={() => fileInputRef.current?.click()}
              >
                {displayImage ? (
                  <>
                    <Image
                      fill
                      src={displayImage}
                      alt='Item'
                      className='w-full h-full object-cover'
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
              {displayImage && (
                <button
                  type='button'
                  onClick={handleRemoveImage}
                  className='text-xs text-destructive hover:underline'
                >
                  Remove image
                </button>
              )}
              <input
                ref={fileInputRef}
                type='file'
                accept='image/*'
                className='hidden'
                onChange={handleImageChange}
              />
            </div>

            {/* Name (English) */}
            <div className='space-y-1.5'>
              <Label className='text-xs'>
                Item Name <span className='text-destructive'>*</span>
              </Label>
              <Input
                placeholder='e.g. Grilled Salmon'
                {...form.register('name_en')}
              />
              {form.formState.errors.name_en && (
                <p className='text-xs text-destructive'>
                  {form.formState.errors.name_en.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div className='space-y-1.5'>
              <Label className='text-xs'>Description</Label>
              <Textarea
                placeholder='Describe this item...'
                className='resize-none text-sm'
                rows={3}
                {...form.register('desc_en')}
              />
            </div>

            {/* Availability + Prep time */}
            <div className='flex items-center gap-4'>
              <div className='flex items-center gap-2 flex-1'>
                <Switch
                  id='available'
                  checked={form.watch('is_available')}
                  onCheckedChange={(v) => form.setValue('is_available', v)}
                />
                <Label htmlFor='available' className='text-xs cursor-pointer'>
                  Available
                </Label>
              </div>
              <div className='flex items-center gap-2 flex-1'>
                <Clock className='w-3.5 h-3.5 text-muted-foreground shrink-0' />
                <Input
                  type='number'
                  placeholder='Prep time (min)'
                  className='h-8 text-xs'
                  {...form.register('prep_time_min', {
                    setValueAs: toNumOrNull,
                  })}
                />
              </div>
            </div>

            {/* Tags */}
            <div className='space-y-1.5'>
              <Label className='text-xs'>Tags</Label>
              <div className='flex gap-2'>
                <Input
                  placeholder='e.g. Vegan, Spicy'
                  className='h-8 text-xs'
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  className='h-8 px-2'
                  onClick={handleAddTag}
                >
                  <Plus className='w-3.5 h-3.5' />
                </Button>
              </div>
              {tags.length > 0 && (
                <div className='flex flex-wrap gap-1.5 mt-1'>
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant='secondary'
                      className='text-xs gap-1 cursor-pointer'
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag}
                      <X className='w-3 h-3' />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Pricing Tab */}
          <TabsContent value='pricing' className='p-4 space-y-4 mt-0'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>
                Price ({currency}) <span className='text-destructive'>*</span>
              </Label>
              <Input
                type='number'
                step='0.01'
                placeholder='0.00'
                {...form.register('price', { setValueAs: toNumber })}
              />
              {form.formState.errors.price && (
                <p className='text-xs text-destructive'>
                  {form.formState.errors.price.message}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Tax / GST (%)</Label>
              <Input
                type='number'
                step='0.1'
                placeholder='0'
                {...form.register('tax_percent', { setValueAs: toNumber })}
              />
              <p className='text-xs text-muted-foreground'>
                Applied to the item price. Leave 0 if not applicable.
              </p>
            </div>

            {form.watch('price') > 0 && (
              <div className='rounded-lg bg-muted/50 p-3 space-y-1'>
                <p className='text-xs text-muted-foreground'>Price summary</p>
                <div className='flex justify-between text-xs'>
                  <span>Base price</span>
                  <span>{formatCurrency(form.watch('price'), currency)}</span>
                </div>
                {form.watch('tax_percent') > 0 && (
                  <div className='flex justify-between text-xs text-muted-foreground'>
                    <span>Tax ({form.watch('tax_percent')}%)</span>
                    <span>
                      {formatCurrency(
                        (form.watch('price') * form.watch('tax_percent')) / 100,
                        currency,
                      )}
                    </span>
                  </div>
                )}
                <Separator />
                <div className='flex justify-between text-xs font-semibold'>
                  <span>Total</span>
                  <span>
                    {formatCurrency(
                      form.watch('price') *
                        (1 + form.watch('tax_percent') / 100),
                      currency,
                    )}
                  </span>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Translations Tab */}
          <TabsContent value='translations' className='p-4 space-y-4 mt-0'>
            <p className='text-xs text-muted-foreground'>
              Add translations so customers can read your menu in their
              language. English is always required.
            </p>
            {SUPPORTED_LANGUAGES.filter((l) => l.code !== 'en').map((lang) => (
              <div key={lang.code} className='space-y-1.5'>
                <Label className='text-xs'>
                  {lang.flag} {lang.label}
                </Label>
                <Input
                  placeholder={`Item name in ${lang.label}`}
                  {...form.register(`name_${lang.code}` as keyof ItemForm)}
                />
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer actions */}
      <div className='px-4 py-3 border-t flex items-center gap-2 shrink-0'>
        {item && onDelete && (
          <Button
            type='button'
            variant='destructive'
            size='sm'
            className='text-xs'
            onClick={onDelete}
          >
            Delete
          </Button>
        )}
        <div className='flex-1' />

        {/* Cancel only on the first tab — Back replaces it elsewhere */}
        {isFirstTab ? (
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='text-xs'
            onClick={onClose}
          >
            Cancel
          </Button>
        ) : (
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='text-xs gap-1'
            onClick={handleBack}
          >
            <ChevronLeft className='w-3.5 h-3.5' />
            Back
          </Button>
        )}

        {/* Next on tabs 1–2; Save Changes / Create Item on the last tab */}
        {!isLastTab ? (
          <Button
            type='button'
            size='sm'
            className='text-xs gap-1'
            onClick={handleNext}
          >
            Next
            <ChevronRight className='w-3.5 h-3.5' />
          </Button>
        ) : (
          <Button
            type='button'
            size='sm'
            className='text-xs'
            disabled={isLoading}
            onClick={form.handleSubmit(handleSubmit, handleSubmitInvalid)}
          >
            {isLoading ? (
              <Loader2 className='w-3.5 h-3.5 animate-spin mr-1' />
            ) : null}
            {item ? 'Save Changes' : 'Create Item'}
          </Button>
        )}
      </div>
    </div>
  );
}
