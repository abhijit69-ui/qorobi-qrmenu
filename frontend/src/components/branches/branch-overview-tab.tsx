'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Eye,
  Globe,
  Mail,
  MapPin,
  Monitor,
  Phone,
  QrCode,
  Trophy,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import { BranchLogoUploader } from '@/components/branches/branch-logo-uploader';
import type { Branch } from '@/types/api';

interface BranchOverviewTabProps {
  branch: Branch;
  /**
   * Reflects the optimistic active state owned by the panel orchestrator
   * (so the Status row stays in sync with the toggle and header badge while
   * a save is in flight).
   */
  isActive: boolean;
}

export function BranchOverviewTab({ branch, isActive }: BranchOverviewTabProps) {
  const { data: analytics } = useBranchAnalytics(branch.id);

  return (
    <>
      {/* ── Branch Logo (deferred upload — uploads to Cloudinary on save) ── */}
      <BranchLogoUploader branch={branch} />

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
                    {analytics.top_items[0].view_count.toLocaleString()} views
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
          <Button variant='outline' size='sm' className='h-7 text-xs' asChild>
            {/* Deep-link to QR codes page so it lands on this branch.
                next/link enables client-side nav + prefetch. */}
            <Link
              href={{ pathname: '/qr-codes', query: { branch: branch.id } }}
            >
              View QR
              <ArrowRight className='w-3 h-3 ml-1' />
            </Link>
          </Button>
        </div>

        {/* Display View link */}
        <DisplayViewRow slug={branch.slug} />
      </div>
    </>
  );
}

// ─── Subcomponents (overview-private) ─────────────────────────────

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


function DisplayViewRow({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/m/${slug}/display`;

  function copy() {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className='rounded-lg border bg-muted/30 px-4 py-3 space-y-3'>
      <div className='flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2.5'>
          <div className='w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0'>
            <Monitor className='w-4 h-4 text-primary' />
          </div>
          <div>
            <p className='text-xs font-medium'>Display View</p>
            <p className='text-[10px] text-muted-foreground'>TV / kiosk mode for wall screens</p>
          </div>
        </div>
        <Button variant='outline' size='sm' className='h-7 text-xs shrink-0' asChild>
          <a href={`/m/${slug}/display`} target='_blank' rel='noopener noreferrer'>
            Open
            <ArrowRight className='w-3 h-3 ml-1' />
          </a>
        </Button>
      </div>

      {/* URL + copy */}
      <div className='flex items-center gap-2 rounded-md bg-muted px-3 py-2'>
        <p className='text-[10px] font-mono text-muted-foreground truncate flex-1'>/m/{slug}/display</p>
        <button
          onClick={copy}
          className='shrink-0 text-muted-foreground hover:text-foreground transition-colors'
          aria-label='Copy display URL'
        >
          {copied ? <Check className='w-3.5 h-3.5 text-green-500' /> : <Copy className='w-3.5 h-3.5' />}
        </button>
      </div>

      {/* Usage hint */}
      <p className='text-[10px] text-muted-foreground leading-relaxed'>
        Open this URL on any TV or kiosk browser. The menu auto-cycles through categories every 8 seconds.
      </p>
    </div>
  );
}
