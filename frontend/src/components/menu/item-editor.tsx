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
  Tag,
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

const itemSchema = z
  .object({
    name_en: z.string().optional(),
    name_th: z.string().optional(),
    name_id: z.string().optional(),
    name_ms: z.string().optional(),
    name_ar: z.string().optional(),
    name_vi: z.string().optional(),
    name_zh: z.string().optional(),
    desc_en: z.string().optional(),
    desc_th: z.string().optional(),
    desc_id: z.string().optional(),
    desc_ms: z.string().optional(),
    desc_ar: z.string().optional(),
    desc_vi: z.string().optional(),
    desc_zh: z.string().optional(),
    price: z.number().min(0, 'Price must be positive'),
    tax_percent: z.number().min(0).max(100),
    prep_time_min: z.number().int().min(0).nullable().optional(),
    is_available: z.boolean(),
    tags: z.array(z.string()),
    deal_active: z.boolean(),
    deal_price: z.number().nullable().optional(),
    deal_label: z.string().optional(),
  })
  .refine(
    (d) =>
      SUPPORTED_LANGUAGES.some(
        (l) => (d[`name_${l.code}` as `name_${typeof l.code}`] ?? '').trim() !== '',
      ),
    { message: 'At least one name is required', path: ['name_en'] },
  )
  .refine(
    (d) =>
      !d.deal_active ||
      (d.deal_price != null && d.deal_price > 0 && d.deal_price < d.price),
    {
      message: 'Deal price must be greater than 0 and less than the regular price',
      path: ['deal_price'],
    },
  );

type ItemForm = z.infer<typeof itemSchema>;

// ─── Wizard step config ───────────────────────────────────────────
// Controls the Next / Back / Save button flow in the editor footer.
// Each tab declares which fields must be valid before "Next" advances.

const TAB_ORDER = ['general', 'pricing', 'translations'] as const;
type TabKey = (typeof TAB_ORDER)[number];

const TAB_FIELDS: Record<TabKey, (keyof ItemForm)[]> = {
  general: [], // name validation is a cross-field refine, checked at submit
  pricing: ['price', 'tax_percent', 'deal_price'],
  translations: [],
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
  deal_active: boolean;
  deal_price: number | null;
  deal_label: string | null;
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

  const buildDefaults = (src?: MenuItem | null) => ({
    name_en: src?.name?.['en'] ?? '',
    name_th: src?.name?.['th'] ?? '',
    name_id: src?.name?.['id'] ?? '',
    name_ms: src?.name?.['ms'] ?? '',
    name_ar: src?.name?.['ar'] ?? '',
    name_vi: src?.name?.['vi'] ?? '',
    desc_en: src?.description?.['en'] ?? '',
    desc_th: src?.description?.['th'] ?? '',
    desc_id: src?.description?.['id'] ?? '',
    desc_ms: src?.description?.['ms'] ?? '',
    desc_ar: src?.description?.['ar'] ?? '',
    desc_vi: src?.description?.['vi'] ?? '',
    price: toNumber(src?.price ?? 0),
    tax_percent: toNumber(src?.tax_percent ?? 0),
    prep_time_min: src?.prep_time_min ?? null,
    is_available: src?.is_available ?? true,
    tags: src?.tags ?? [],
    deal_active: src?.deal_active ?? false,
    deal_price: src?.deal_price != null ? toNumber(src.deal_price) : null,
    deal_label: src?.deal_label ?? '',
  });

  const form = useForm<ItemForm>({
    resolver: zodResolver(itemSchema),
    defaultValues: buildDefaults(item),
  });

  useEffect(() => {
    if (item) {
      form.reset(buildDefaults(item));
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
    const name: Record<string, string> = {};
    const description: Record<string, string> = {};

    for (const lang of SUPPORTED_LANGUAGES) {
      const n = (data[`name_${lang.code}` as keyof ItemForm] as string | undefined)?.trim();
      if (n) name[lang.code] = n;
      const d = (data[`desc_${lang.code}` as keyof ItemForm] as string | undefined)?.trim();
      if (d) description[lang.code] = d;
    }

    onSave({
      name,
      description: Object.keys(description).length > 0 ? description : null,
      price: data.price,
      tax_percent: data.tax_percent,
      prep_time_min: data.prep_time_min ?? null,
      is_available: data.is_available,
      tags: data.tags,
      image_url: imageUrl,
      image_file: imageFile,
      deal_active: data.deal_active,
      deal_price: data.deal_active ? (data.deal_price ?? null) : null,
      deal_label: data.deal_active ? (data.deal_label?.trim() || null) : null,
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
  // The cross-field refine (at least one name) fires on name_en — if
  // name_en itself is empty but another language is filled, the refine
  // won't fire. If ALL names are empty, redirect to translations tab
  // so the user knows they need to fill at least one language.
  function handleSubmitInvalid(errors: FieldErrors<ItemForm>) {
    // Pricing errors → pricing tab
    if (TAB_FIELDS.pricing.some((f) => errors[f])) {
      setCurrentTab('pricing');
      return;
    }
    // Refine "at least one name" fires on name_en — send to translations
    if (errors.name_en) {
      setCurrentTab('translations');
      return;
    }
  }

  return (
    <div className='flex flex-col h-full flex-1 min-h-0'>
      {/* Header */}
      <div className='flex items-center justify-between px-4 py-3 border-b shrink-0'>
        <h3 className='text-sm font-semibold'>
          {item ? 'Edit Item' : 'Add Item'}
        </h3>
        <button
          onClick={onClose}
          className='hidden lg:block text-muted-foreground hover:text-foreground transition-colors'
          aria-label='Close'
        >
          <X className='w-4 h-4' />
        </button>
      </div>

      {/* Content */}
      <div className='flex-1 overflow-y-auto min-h-0'>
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
                Item Name — English{' '}
                <span className='text-muted-foreground font-normal'>(or use Translations tab for other languages)</span>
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
              <Label className='text-xs'>Description — English</Label>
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

            <Separator />

            {/* Deal / Special Offer */}
            <div className='space-y-3'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='flex items-center gap-1.5'>
                    <Tag className='w-3.5 h-3.5 text-orange-500' />
                    <Label className='text-xs font-medium'>Special Deal</Label>
                  </div>
                  <p className='text-xs text-muted-foreground mt-0.5'>
                    Highlighted on the display board with a deal badge
                  </p>
                </div>
                <Switch
                  id='deal_active'
                  checked={form.watch('deal_active')}
                  onCheckedChange={(v) => form.setValue('deal_active', v)}
                />
              </div>

              {form.watch('deal_active') && (
                <div className='space-y-3 pl-1'>
                  <div className='space-y-1.5'>
                    <Label className='text-xs'>
                      Deal Price ({currency}) <span className='text-destructive'>*</span>
                    </Label>
                    <Input
                      type='number'
                      step='0.01'
                      placeholder='0.00'
                      {...form.register('deal_price', { setValueAs: toNumOrNull })}
                    />
                    {form.formState.errors.deal_price && (
                      <p className='text-xs text-destructive'>
                        {form.formState.errors.deal_price.message}
                      </p>
                    )}
                  </div>

                  <div className='space-y-1.5'>
                    <Label className='text-xs'>Deal Label</Label>
                    <Input
                      placeholder='e.g. Wednesday Special'
                      {...form.register('deal_label')}
                    />
                    <p className='text-xs text-muted-foreground'>
                      Short label shown on the display board badge
                    </p>
                  </div>

                  {(() => {
                    const dealPrice = form.watch('deal_price');
                    const basePrice = form.watch('price');
                    const dealLabel = form.watch('deal_label');
                    if (!dealPrice || dealPrice <= 0 || dealPrice >= basePrice) return null;
                    return (
                      <div className='rounded-lg border border-orange-200 bg-orange-50 p-3 space-y-2'>
                        <p className='text-xs text-orange-700 font-medium'>Deal preview</p>
                        <div className='flex items-baseline gap-2'>
                          <span className='line-through text-muted-foreground text-sm'>
                            {formatCurrency(basePrice, currency)}
                          </span>
                          <span className='font-bold text-lg text-orange-600'>
                            {formatCurrency(dealPrice, currency)}
                          </span>
                        </div>
                        {dealLabel?.trim() && (
                          <span className='inline-block text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full font-medium'>
                            {dealLabel.trim()}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Translations Tab */}
          <TabsContent value='translations' className='p-4 space-y-5 mt-0'>
            <p className='text-xs text-muted-foreground'>
              Add translations so customers can read your menu in their
              language. Fill whichever languages your customers use.
            </p>
            {form.formState.errors.name_en && (
              <p className='text-xs text-destructive'>
                {form.formState.errors.name_en.message}
              </p>
            )}
            {SUPPORTED_LANGUAGES.filter((l) => l.code !== 'en').map((lang) => (
              <div key={lang.code} className='space-y-2'>
                <p className='text-xs font-medium'>
                  {lang.flag} {lang.nativeLabel}
                </p>
                <div className='space-y-1.5'>
                  <Label className='text-xs text-muted-foreground'>{lang.nativeName}</Label>
                  <Input
                    placeholder={lang.namePlaceholder}
                    dir={('rtl' in lang && lang.rtl) ? 'rtl' : undefined}
                    {...form.register(`name_${lang.code}` as keyof ItemForm)}
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label className='text-xs text-muted-foreground'>{lang.nativeDescription}</Label>
                  <Textarea
                    placeholder={lang.descPlaceholder}
                    className='resize-none text-sm'
                    rows={2}
                    dir={('rtl' in lang && lang.rtl) ? 'rtl' : undefined}
                    {...form.register(`desc_${lang.code}` as keyof ItemForm)}
                  />
                </div>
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
