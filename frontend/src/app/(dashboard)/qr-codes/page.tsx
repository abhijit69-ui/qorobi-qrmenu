'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/dashboard/page-header';
import { QrPreview } from '@/components/qr/qr-preview';
import { PrintCard } from '@/components/qr/print-card';
import { QrPerformance } from '@/components/qr/qr-performance';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Copy,
  Download,
  ExternalLink,
  Check,
  Lock,
  Table2,
  Wallpaper,
  Smartphone,
  Receipt,
  Plus,
  Minus,
} from 'lucide-react';
import {
  useCurrentBusiness,
  useCurrentBranch,
  useBusinesses,
  useBranches,
} from '@/hooks/use-businesses';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import { toast } from 'sonner';

const FRONTEND_URL =
  process.env.NEXT_PUBLIC_FRONTEND_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');

export default function QrCodesPage() {
  const currentBusiness = useCurrentBusiness();
  const currentBranch = useCurrentBranch();
  useBusinesses();
  useBranches(currentBusiness?.id ?? null);

  const { data: analytics } = useBranchAnalytics(currentBranch?.id ?? null);
  const [copied, setCopied] = useState(false);
  const [qrColor, setQrColor] = useState(
    currentBranch?.theme_color ?? '#7C3AED',
  );
  const [showLogo, setShowLogo] = useState(true);
  const [tableCount, setTableCount] = useState(10);

  useEffect(() => {
    if (currentBranch?.theme_color) setQrColor(currentBranch.theme_color);
  }, [currentBranch?.theme_color]);

  const menuUrl = currentBranch
    ? `${FRONTEND_URL}/m/${currentBranch.slug}`
    : '';

  async function handleCopyLink() {
    await navigator.clipboard.writeText(menuUrl);
    setCopied(true);
    toast.success('Link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownloadPng() {
    if (!currentBranch) return;
    try {
      const svg = document.querySelector('#qr-preview-svg svg') as SVGElement;
      if (!svg) return;

      // Clone so we can mutate without affecting the live DOM
      const clone = svg.cloneNode(true) as SVGElement;

      // If there's a logo, replace the external href with a base64 data URL
      // so the canvas doesn't get tainted by cross-origin image restrictions.
      const logoHref = showLogo ? currentBranch.logo_url : null;
      if (logoHref) {
        const imgEl = clone.querySelector('image');
        if (imgEl) {
          try {
            const res = await fetch(logoHref);
            const blob = await res.blob();
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.readAsDataURL(blob);
            });
            imgEl.setAttribute('href', dataUrl);
            imgEl.setAttribute('xlink:href', dataUrl);
          } catch {
            // If logo fetch fails, remove it rather than taint the canvas
            imgEl.remove();
          }
        }
      }

      const svgData = new XMLSerializer().serializeToString(clone);
      const canvas = document.createElement('canvas');
      const size = 1024;
      const padding = 80;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;

      await new Promise<void>((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, padding, padding, size - padding * 2, size - padding * 2);
          URL.revokeObjectURL(img.src);
          const link = document.createElement('a');
          link.download = `qr-${currentBranch.slug}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          toast.success('QR PNG downloaded');
          resolve();
        };
        img.onerror = reject;
        const blob = new Blob([svgData], { type: 'image/svg+xml' });
        img.src = URL.createObjectURL(blob);
      });
    } catch {
      toast.error('Download failed');
    }
  }

  async function handleDownloadSvg() {
    if (!currentBranch) return;
    try {
      const svg = document.querySelector('#qr-preview-svg svg') as SVGElement;
      if (!svg) return;
      const svgData = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `qr-${currentBranch.slug}.svg`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success('QR SVG downloaded');
    } catch {
      toast.error('Download failed');
    }
  }

  if (!currentBranch) {
    return (
      <div className='flex flex-col min-h-full'>
        <PageHeader
          title='QR Codes'
          description='Create and manage your restaurant QR codes'
        />
        <div className='flex-1 flex items-center justify-center p-6'>
          <p className='text-muted-foreground text-sm'>
            Select a branch to manage QR codes.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='flex flex-col min-h-full'>
      <PageHeader
        title='QR Codes'
        description='Create, customize and manage your restaurant QR codes'
        actions={
          <Button size='sm' variant='outline' asChild>
            <a href={menuUrl} target='_blank' rel='noopener noreferrer'>
              <ExternalLink className='w-3.5 h-3.5 mr-1.5' />
              Preview Menu
            </a>
          </Button>
        }
      />

      <div className='p-6 grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch'>
        {/* ── Left panel (2 cols) ── */}
        <div className='lg:col-span-3 space-y-6'>
          {/* QR Card */}
          <div className='rounded-xl border bg-card p-5 space-y-5'>
            <div className='flex items-center justify-between'>
              <div>
                <h3 className='text-sm font-semibold'>Your Menu QR Code</h3>
                <p className='text-xs text-muted-foreground'>
                  Customers scan this QR to view your menu
                </p>
              </div>
              <Badge
                variant={currentBranch.is_active ? 'default' : 'secondary'}
              >
                {currentBranch.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            {/* QR Preview + Tabs */}
            <Tabs defaultValue='qr-only'>
              <TabsList className='w-full'>
                <TabsTrigger value='qr-only' className='flex-1 text-xs'>
                  QR Only
                </TabsTrigger>
                <TabsTrigger value='print-card' className='flex-1 text-xs'>
                  Print Card
                </TabsTrigger>
              </TabsList>

              <TabsContent value='qr-only' className='space-y-4 mt-4'>
                <div id='qr-preview-svg'>
                  <QrPreview
                    url={menuUrl}
                    color={qrColor}
                    logoUrl={showLogo ? currentBranch.logo_url : null}
                  />
                </div>
                <div className='flex gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='flex-1'
                    onClick={handleDownloadPng}
                  >
                    <Download className='w-3.5 h-3.5 mr-1.5' />
                    Download PNG
                  </Button>
                  <Button
                    variant='outline'
                    size='sm'
                    className='flex-1'
                    onClick={handleDownloadSvg}
                  >
                    <Download className='w-3.5 h-3.5 mr-1.5' />
                    Download SVG
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value='print-card' className='mt-4'>
                <PrintCard
                  url={menuUrl}
                  businessName={currentBusiness?.name ?? ''}
                  branchName={currentBranch.name}
                  logoUrl={currentBranch.logo_url}
                  themeColor={qrColor}
                  showLogo={showLogo}
                  onShowLogoChange={setShowLogo}
                />
              </TabsContent>
            </Tabs>

            {/* Menu URL + Copy */}
            <div className='flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2'>
              <span className='text-xs text-muted-foreground truncate flex-1'>
                {menuUrl}
              </span>
              <Button
                size='sm'
                variant='ghost'
                className='h-7 px-2'
                onClick={handleCopyLink}
              >
                {copied ? (
                  <Check className='w-3.5 h-3.5 text-green-500' />
                ) : (
                  <Copy className='w-3.5 h-3.5' />
                )}
              </Button>
            </div>

            {/* Slug lock notice */}
            {currentBranch.slug_locked && (
              <div className='flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2'>
                <Lock className='w-3.5 h-3.5' />
                <span>
                  This QR code URL is permanently locked. Any menu updates will
                  be reflected in real-time.
                </span>
              </div>
            )}
          </div>

          {/* QR Customization */}
          <div className='rounded-xl border bg-card p-5 space-y-4'>
            <div>
              <h3 className='text-sm font-semibold'>QR Code Customization</h3>
              <p className='text-xs text-muted-foreground'>
                Make your QR code match your brand
              </p>
            </div>
            <div className='space-y-3'>
              <Label className='text-xs'>Primary Color</Label>
              <div className='flex items-center gap-4'>
                <div className='flex items-center gap-3 shrink-0'>
                  <input
                    type='color'
                    value={qrColor}
                    onChange={(e) => setQrColor(e.target.value)}
                    className='w-10 h-10 rounded-lg border cursor-pointer'
                  />
                  <Input
                    value={qrColor}
                    onChange={(e) => setQrColor(e.target.value)}
                    className='h-9 text-xs font-mono uppercase w-[100px]'
                  />
                </div>
                <div className='flex items-center gap-2 flex-wrap'>
                  {[
                    '#7C3AED',
                    '#DC2626',
                    '#16A34A',
                    '#1D4ED8',
                    '#000000',
                    '#EA580C',
                    '#0D9488',
                    '#BE185D',
                  ].map((color) => (
                    <button
                      key={color}
                      onClick={() => setQrColor(color)}
                      className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                        qrColor === color
                          ? 'border-foreground scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className='text-xs text-muted-foreground'>
              Tip: Darker colors scan better. Avoid light colors on white
              backgrounds.
            </p>
            {currentBranch.logo_url && (
              <div className='flex items-center justify-between pt-2 border-t'>
                <div>
                  <Label className='text-xs'>Center Logo</Label>
                  <p className='text-[11px] text-muted-foreground'>
                    Show your branch logo in the QR code
                  </p>
                </div>
                <Switch checked={showLogo} onCheckedChange={setShowLogo} />
              </div>
            )}
          </div>

          {/* Where to Use */}
          <div className='rounded-xl border bg-card p-5 space-y-4'>
            <div>
              <h3 className='text-sm font-semibold'>
                Where to Use Your QR Code
              </h3>
              <p className='text-xs text-muted-foreground'>
                Best practices for maximum scans
              </p>
            </div>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
              {[
                { icon: Table2, title: 'Table Tents', desc: 'Place on tables' },
                {
                  icon: Wallpaper,
                  title: 'Wall Posters',
                  desc: 'High visibility areas',
                },
                { icon: Receipt, title: 'Receipts', desc: 'Print on receipts' },
                {
                  icon: Smartphone,
                  title: 'Social Media',
                  desc: 'Share digital menu',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className='flex flex-col items-center text-center gap-1.5 p-3 rounded-lg bg-muted/30'
                >
                  <Icon className='w-5 h-5 text-muted-foreground' />
                  <span className='text-xs font-medium'>{title}</span>
                  <span className='text-[10px] text-muted-foreground'>
                    {desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Table QR Codes */}
          {currentBranch.ordering_enabled && (
            <div className='rounded-xl border bg-card p-5 space-y-4'>
              <div>
                <h3 className='text-sm font-semibold'>Table QR Codes</h3>
                <p className='text-xs text-muted-foreground'>
                  Generate per-table QR codes that auto-fill the table number in orders
                </p>
              </div>
              <div className='flex items-center gap-3'>
                <Label className='text-xs'>Number of tables</Label>
                <div className='flex items-center gap-2'>
                  <Button size='sm' variant='outline' className='h-8 w-8 p-0' onClick={() => setTableCount(Math.max(1, tableCount - 1))}>
                    <Minus className='w-3.5 h-3.5' />
                  </Button>
                  <span className='w-8 text-center font-semibold text-sm'>{tableCount}</span>
                  <Button size='sm' variant='outline' className='h-8 w-8 p-0' onClick={() => setTableCount(Math.min(50, tableCount + 1))}>
                    <Plus className='w-3.5 h-3.5' />
                  </Button>
                </div>
              </div>
              <div className='grid grid-cols-5 sm:grid-cols-10 gap-2'>
                {Array.from({ length: tableCount }, (_, i) => (
                  <div key={i} className='text-center text-[10px] text-muted-foreground bg-muted/30 rounded-md py-1.5 font-mono'>
                    T{i + 1}
                  </div>
                ))}
              </div>
              <Button
                size='sm'
                variant='outline'
                className='w-full'
                onClick={() => {
                  const urls = Array.from({ length: tableCount }, (_, i) =>
                    `Table ${i + 1}: ${menuUrl}?t=T${i + 1}`
                  ).join('\n');
                  navigator.clipboard.writeText(urls);
                  toast.success(`${tableCount} table URLs copied to clipboard`);
                }}
              >
                <Copy className='w-3.5 h-3.5 mr-1.5' />
                Copy All Table URLs
              </Button>
              <p className='text-[11px] text-muted-foreground'>
                Use these URLs to generate QR codes with any QR generator, or print them as table tent cards. Each URL auto-fills the table number when customers place an order.
              </p>
            </div>
          )}
        </div>

        {/* ── Right panel ── */}
        <div className='lg:col-span-2 flex flex-col gap-6 self-stretch'>
          {/* Performance */}
          <QrPerformance
            totalScans={analytics?.total_scans ?? 0}
            uniqueVisitors={analytics?.unique_visitors ?? 0}
            scansLast7Days={analytics?.scans_by_period ?? []}
            themeColor={qrColor}
          />

          {/* QR Settings */}
          <div className='rounded-xl border bg-card p-6 flex-1 flex flex-col gap-5'>
            <h3 className='text-base font-semibold'>QR Code Settings</h3>
            <div className='flex flex-col gap-4 text-sm flex-1 mt-10'>
              <div className='flex items-center justify-between py-2 border-b border-border/50'>
                <span className='text-muted-foreground'>Assigned Branch</span>
                <span className='font-medium'>{currentBranch.name}</span>
              </div>
              <div className='flex items-center justify-between py-2 border-b border-border/50'>
                <span className='text-muted-foreground'>Status</span>
                <Badge
                  variant={currentBranch.is_active ? 'default' : 'secondary'}
                >
                  {currentBranch.is_active ? 'Active & Scannable' : 'Inactive'}
                </Badge>
              </div>
              <div className='flex items-center justify-between py-2 border-b border-border/50'>
                <span className='text-muted-foreground'>Slug</span>
                <span className='font-mono text-xs'>
                  /m/{currentBranch.slug}
                </span>
              </div>
              <div className='flex items-center justify-between py-2'>
                <span className='text-muted-foreground'>Slug Locked</span>
                <span className='font-medium'>
                  {currentBranch.slug_locked ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
            <div className='rounded-lg bg-primary/5 border border-primary/10 p-4 space-y-1 mt-auto'>
              <p className='text-sm font-medium text-primary'>
                This QR code will always point to your menu.
              </p>
              <p className='text-xs text-muted-foreground'>
                Any menu updates will be reflected in real-time.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
