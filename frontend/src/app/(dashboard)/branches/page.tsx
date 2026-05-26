'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { PageHeader } from '@/components/dashboard/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  Plus,
  MapPin,
  Eye,
  Users,
  Trophy,
  Crown,
  Store,
  QrCode,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useBranchStore } from '@/stores/branch-store';
import { useBusinesses, useBranches } from '@/hooks/use-businesses';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import { useIsMobile } from '@/hooks/use-mobile';
import { BranchDetailPanel } from '@/components/branches/branch-detail-panel';
import type { Branch } from '@/types/api';

export default function BranchesPage() {
  const { currentBusiness, currentBranch } = useBranchStore();
  useBusinesses();
  const { data: branches, isLoading } = useBranches(
    currentBusiness?.id ?? null,
  );
  const isMobile = useIsMobile();

  // Track only the *id* of the selected branch — derive the actual Branch
  // object from the cached list so it stays fresh after mutations / refetches.
  // (Holding the full Branch object in state would snapshot it and go stale
  // every time `setQueryData`/`invalidateQueries` updates the cache.)
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  const selectedBranch = useMemo(
    () => branches?.find((b) => b.id === selectedBranchId) ?? null,
    [branches, selectedBranchId],
  );

  const isPanelOpen = selectedBranch !== null;
  const atLimit =
    currentBusiness &&
    branches &&
    branches.length >= currentBusiness.branch_limit;

  return (
    <div className='flex flex-col h-screen overflow-hidden'>
      <PageHeader
        title='Branches'
        description='Manage all your branches.'
        actions={
          <>
            <Badge variant='outline' className='gap-1 text-xs'>
              <Crown className='w-3 h-3' />
              {currentBusiness?.subscription_plan ?? '—'}
            </Badge>
            <Button size='sm' disabled={!!atLimit}>
              <Plus className='w-3.5 h-3.5 mr-1.5' />
              Add Branch
            </Button>
          </>
        }
      />

      {/* Main layout — shrinks when panel opens */}
      <div className='flex flex-1 overflow-hidden'>
        <div
          className={`flex flex-col flex-1 overflow-y-auto transition-all duration-200 ${
            isPanelOpen ? 'lg:mr-96' : ''
          }`}
        >
          <div className='p-6 space-y-6'>
            {/* Plan banner */}
            {currentBusiness && (
              <div className='flex items-center justify-between rounded-xl border bg-card px-5 py-4'>
                <div className='flex items-center gap-3'>
                  <div className='w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0'>
                    <Store className='w-4 h-4 text-primary' />
                  </div>
                  <div>
                    <p className='text-sm font-medium'>
                      You&apos;re on the{' '}
                      <span className='capitalize'>
                        {currentBusiness.subscription_plan}
                      </span>{' '}
                      Plan
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      Your plan includes {currentBusiness.branch_limit} branch
                      {currentBusiness.branch_limit > 1 ? 'es' : ''}.
                      {atLimit && ' Upgrade to add more branches.'}
                    </p>
                  </div>
                </div>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-xs shrink-0'
                >
                  View Plans
                </Button>
              </div>
            )}

            {/* Section header */}
            <div className='flex items-center justify-between'>
              <h2 className='text-base font-semibold'>Your Branches</h2>
              {branches && branches.length > 0 && (
                <span className='text-xs text-muted-foreground'>
                  {branches.length} of {currentBusiness?.branch_limit ?? 0}
                </span>
              )}
            </div>

            {/* Grid */}
            {isLoading ? (
              <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'>
                {[1, 2].map((i) => (
                  <Skeleton key={i} className='h-[380px] rounded-xl' />
                ))}
              </div>
            ) : branches && branches.length > 0 ? (
              <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'>
                {branches.map((branch, idx) => (
                  <BranchCard
                    key={branch.id}
                    branch={branch}
                    isPrimary={idx === 0}
                    isSelected={selectedBranch?.id === branch.id}
                    isCurrent={currentBranch?.id === branch.id}
                    onSelect={() =>
                      setSelectedBranchId((prev) =>
                        prev === branch.id ? null : branch.id,
                      )
                    }
                  />
                ))}

                {/* Locked "Add More" card when at limit */}
                {atLimit && <LockedBranchCard />}
              </div>
            ) : (
              <div className='text-center py-16 rounded-xl border bg-card'>
                <Store className='w-10 h-10 text-muted-foreground mx-auto mb-3' />
                <p className='text-sm font-medium'>No branches yet</p>
                <p className='text-xs text-muted-foreground mt-1'>
                  Create your first branch to get started.
                </p>
                <Button size='sm' className='mt-4'>
                  <Plus className='w-3.5 h-3.5 mr-1.5' />
                  Add Branch
                </Button>
              </div>
            )}

            {/* Premium upsell footer */}
            {currentBusiness?.subscription_plan === 'starter' && (
              <div className='rounded-xl border bg-card p-5'>
                <div className='flex items-start gap-4 flex-wrap'>
                  <div className='flex items-center gap-3 flex-1 min-w-[240px]'>
                    <div className='w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0'>
                      <Crown className='w-4 h-4 text-primary' />
                    </div>
                    <div>
                      <p className='text-sm font-semibold'>
                        Unlock Multi-Branch Management
                      </p>
                      <p className='text-xs text-muted-foreground mt-0.5'>
                        Add unlimited branches, view analytics per location, and
                        manage everything from one dashboard.
                      </p>
                    </div>
                  </div>
                  <div className='flex flex-wrap gap-x-6 gap-y-2 text-xs items-center'>
                    {[
                      'Unlimited Branches',
                      'Branch-wise Analytics',
                      'Priority Support',
                    ].map((f) => (
                      <div key={f} className='flex items-center gap-1.5'>
                        <CheckCircle2 className='w-3.5 h-3.5 text-primary' />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                  <Button size='sm' className='shrink-0'>
                    Upgrade
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Detail panel */}
        {/* Desktop (≥ lg): fixed slide-in right panel */}
        {isPanelOpen && selectedBranch && (
          <div className='hidden lg:flex fixed right-0 top-0 bottom-0 w-96 border-l bg-background z-20 flex-col shadow-xl mt-14'>
            <BranchDetailPanel
              branch={selectedBranch}
              onClose={() => setSelectedBranchId(null)}
            />
          </div>
        )}
      </div>

      {/* Mobile + tablet portrait (< lg): bottom sheet
          Mounted at root so the sheet's open/close animations work cleanly. */}
      <Sheet
        open={isMobile && isPanelOpen}
        onOpenChange={(open) => {
          if (!open) setSelectedBranchId(null);
        }}
      >
        <SheetContent
          side='bottom'
          // Hide the default floating X — the BranchDetailPanel's own header
          // includes a clearly placed close button on every breakpoint, so a
          // second floating one would be visually crowded by the panel's
          // colored dot + name + Active badge in the header.
          showCloseButton={false}
          // Use the `data-[side=bottom]:h-[Xsvh]` form rather than a plain
          // `h-[Xsvh]`. The shadcn SheetContent base class includes
          // `data-[side=bottom]:h-auto`, which is variant-scoped and would
          // otherwise win on CSS specificity over an unscoped override,
          // letting the sheet expand to its content's natural height
          // (effectively full-screen when the panel content is dense, e.g.
          // on narrow phones where rows wrap and stack taller).
          // Matching the variant lets twMerge dedupe the base correctly.
          className='p-0 data-[side=bottom]:h-[80svh] rounded-t-2xl flex flex-col overflow-hidden lg:hidden'
        >
          {/* a11y: required Title + Description for Radix Dialog */}
          <SheetTitle className='sr-only'>Branch details</SheetTitle>
          <SheetDescription className='sr-only'>
            View and edit branch information, settings, and analytics.
          </SheetDescription>
          {/* Drag pill — visual swipe-to-dismiss cue */}
          <div className='flex justify-center pt-2.5 pb-1 shrink-0'>
            <div className='w-9 h-1 rounded-full bg-muted-foreground/25' />
          </div>
          {selectedBranch && (
            <BranchDetailPanel
              branch={selectedBranch}
              onClose={() => setSelectedBranchId(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ─── Branch Card ──────────────────────────────────────────────────

function BranchCard({
  branch,
  isPrimary,
  isSelected,
  onSelect,
}: {
  branch: Branch;
  isPrimary: boolean;
  isSelected: boolean;
  isCurrent: boolean;
  onSelect: () => void;
}) {
  const { data: analytics } = useBranchAnalytics(branch.id);

  const logoUrl = branch.logo_url;

  return (
    <div
      onClick={onSelect}
      className={`relative rounded-xl border bg-card cursor-pointer transition-all overflow-hidden ${
        isSelected
          ? 'border-primary shadow-md ring-1 ring-primary/20'
          : 'hover:border-primary/40 hover:shadow-sm'
      }`}
    >
      {/* ── Image Hero ── */}
      <div className='relative h-44 bg-muted overflow-hidden'>
        {logoUrl ? (
          <Image
            fill
            src={logoUrl}
            alt={branch.name}
            className='object-cover'
            sizes='(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw'
          />
        ) : (
          /* Placeholder gradient when no image is set */
          <div className='w-full h-full flex flex-col items-center justify-center gap-2 bg-linear-to-br from-muted to-muted/60'>
            <Store className='w-8 h-8 text-muted-foreground/30' />
            <span className='text-[10px] text-muted-foreground/50'>
              No image
            </span>
          </div>
        )}

        {/* Overlay badges */}
        <div className='absolute top-2.5 left-2.5 flex items-center gap-1.5'>
          {isPrimary && (
            <span className='text-[10px] font-medium px-2 py-0.5 rounded-full bg-background/85 backdrop-blur-sm border text-foreground'>
              Primary Branch
            </span>
          )}
        </div>

        {/* Selected checkmark */}
        {isSelected && (
          <div className='absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center shadow'>
            <CheckCircle2 className='w-3 h-3 text-primary-foreground' />
          </div>
        )}
      </div>

      {/* ── Card Body ── */}
      <div className='p-4 space-y-3'>
        {/* Name + status */}
        <div>
          <div className='flex items-center gap-2'>
            <div
              className='w-2.5 h-2.5 rounded-full shrink-0'
              style={{ backgroundColor: branch.theme_color }}
            />
            <h3 className='text-sm font-semibold truncate'>{branch.name}</h3>
            <Badge
              variant={branch.is_active ? 'default' : 'secondary'}
              className='text-[10px] shrink-0'
            >
              {branch.is_active ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          {branch.address && (
            <p className='text-xs text-muted-foreground mt-1 flex items-start gap-1'>
              <MapPin className='w-3 h-3 mt-0.5 shrink-0' />
              <span className='line-clamp-1'>{branch.address}</span>
            </p>
          )}
        </div>

        {/* Stats row */}
        <div className='grid grid-cols-3 gap-2 py-1'>
          <StatPill
            icon={<Eye className='w-3 h-3 text-muted-foreground' />}
            value={(analytics?.total_scans ?? 0).toLocaleString()}
            label='Scans (30d)'
          />
          <StatPill
            icon={<Users className='w-3 h-3 text-muted-foreground' />}
            value={(analytics?.unique_visitors ?? 0).toLocaleString()}
            label='Unique Visitors'
          />
          <StatPill
            icon={<Trophy className='w-3 h-3 text-muted-foreground' />}
            value={analytics?.top_items?.[0]?.item_name ?? '—'}
            label='Top Item'
          />
        </div>

        {/* Last updated — TODO: surface once `updated_at` is added to BranchResponse */}

        {/* Footer actions */}
        <div className='flex items-center gap-2 pt-1 border-t'>
          <Button
            size='sm'
            variant={isSelected ? 'default' : 'outline'}
            className='flex-1 h-8 text-xs'
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
          >
            Manage
          </Button>
          <Button
            size='sm'
            variant='outline'
            className='h-8 text-xs px-3'
            asChild
            onClick={(e) => e.stopPropagation()}
          >
            <a href='/qr-codes'>
              <QrCode className='w-3.5 h-3.5 mr-1.5' />
              View QR
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Locked "Add More Branches" Card ─────────────────────────────

function LockedBranchCard() {
  // TODO: derive next-tier plan name dynamically once stripe webhooks
  // are wired (e.g. starter → growth → scale). Hardcoded for now.
  const nextPlan = 'Growth';

  return (
    <div className='rounded-xl border bg-card overflow-hidden'>
      {/* Dark placeholder image with lock overlay */}
      <div className='relative h-44 bg-muted/40 flex items-center justify-center'>
        <div className='w-11 h-11 rounded-full bg-background/25 backdrop-blur-sm border border-white/10 flex items-center justify-center'>
          <Lock className='w-5 h-5 text-foreground/60' />
        </div>
      </div>

      {/* Body */}
      <div className='p-4 flex flex-col items-center text-center gap-3'>
        <div>
          <p className='text-sm font-semibold'>Add More Branches</p>
          <p className='text-xs text-muted-foreground mt-1'>
            Upgrade to {nextPlan} to manage multiple branches.
          </p>
        </div>
        <Button size='sm' className='w-full'>
          <Crown className='w-3.5 h-3.5 mr-1.5' />
          Upgrade to {nextPlan}
        </Button>
      </div>
    </div>
  );
}

// ─── Stat Pill ────────────────────────────────────────────────────

function StatPill({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className='flex flex-col gap-0.5 min-w-0'>
      <div className='flex items-center gap-1 min-w-0'>
        <span className='shrink-0'>{icon}</span>
        <span className='text-sm font-semibold leading-tight truncate'>
          {value}
        </span>
      </div>
      <p className='text-[10px] text-muted-foreground leading-tight truncate'>
        {label}
      </p>
    </div>
  );
}
