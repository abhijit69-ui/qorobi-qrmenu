'use client';

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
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
import { useBusinesses, useBranches, useCurrentBusiness } from '@/hooks/use-businesses';
import { useBranchAnalytics } from '@/hooks/use-analytics';
import { useIsMobile } from '@/hooks/use-mobile';
import { BranchDetailPanel } from '@/components/branches/branch-detail-panel';
import { CreateBranchSheet } from '@/components/branches/create-branch-sheet';
import type { Branch } from '@/types/api';

export default function BranchesPage() {
  const currentBusiness = useCurrentBusiness();
  useBusinesses();
  const { data: branches, isLoading } = useBranches(
    currentBusiness?.id ?? null,
  );
  const isMobile = useIsMobile();

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [createSheetOpen, setCreateSheetOpen] = useState(false);

  const selectedBranch = useMemo(
    () => branches?.find((b) => b.id === selectedBranchId) ?? null,
    [branches, selectedBranchId],
  );

  const isPanelOpen = selectedBranch !== null;

  const branchLimit = currentBusiness?.branch_limit ?? 0;
  const branchCount = branches?.length ?? 0;
  const atLimit = currentBusiness && branches && branchCount >= branchLimit;

  // Locked cards: show (nextPlanLimit - currentPlanLimit) locked cards
  // Starter(1) → 2 locked, Growth(3) → 1 locked, Pro(10) → 0 locked
  const lockedCardCount = useMemo(() => {
    if (!currentBusiness) return 0;
    const plan = currentBusiness.subscription_plan;
    if (plan === 'starter') return 2;
    if (plan === 'growth') return 1;
    return 0;
  }, [currentBusiness]);

  // Next plan name for locked card messaging
  const nextPlanName = useMemo(() => {
    const plan = currentBusiness?.subscription_plan;
    if (plan === 'starter') return 'Growth';
    if (plan === 'growth') return 'Pro';
    return null;
  }, [currentBusiness]);

  // Stable selection handler — toggles selection by id. Memoized so
  // BranchCard (wrapped in React.memo) doesn't re-render every time the
  // page itself re-renders (e.g. when `selectedBranchId` flips).
  const handleSelectBranch = useCallback((id: string) => {
    setSelectedBranchId((prev) => (prev === id ? null : id));
  }, []);

  // Focus restoration: when the panel closes (Escape, X button, sheet
  // dismiss), return focus to the card that originally opened it. We
  // track the latest selected id in a ref so `handleClosePanel` can stay
  // stable (no `selectedBranchId` in its deps) while still reading the
  // most recent value at the moment of close.
  const lastSelectedIdRef = useRef<string | null>(null);
  useEffect(() => {
    lastSelectedIdRef.current = selectedBranchId;
  }, [selectedBranchId]);

  const handleClosePanel = useCallback(() => {
    const prevId = lastSelectedIdRef.current;
    setSelectedBranchId(null);
    if (!prevId) return;
    // Defer to next frame so the panel is unmounted before we move focus
    // back — otherwise focus would still be inside the (about-to-be-gone)
    // panel's tree at the moment we call .focus().
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(`[data-branch-id="${prevId}"]`)
        ?.focus();
    });
  }, []);

  // Escape-to-close on the desktop panel. The mobile bottom-sheet is a Radix
  // Dialog and gets this for free; the desktop fixed `<aside>` does not.
  useEffect(() => {
    if (!isPanelOpen || isMobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClosePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPanelOpen, isMobile, handleClosePanel]);

  // Match skeleton count to the user's branch_limit so the loading shape
  // mirrors what's about to render (no CLS when cards arrive). Fall back to
  // 3 before the business query has resolved.
  const skeletonCount = currentBusiness?.branch_limit ?? 3;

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
            <Button
              size='sm'
              disabled={!!atLimit}
              onClick={() => setCreateSheetOpen(true)}
            >
              <Plus className='w-3.5 h-3.5 mr-1.5' />
              Add Branch
            </Button>
          </>
        }
      />

      {/* Main layout — shrinks when panel opens.
          `transition-[margin-right]` instead of `transition-all` so we don't
          accidentally animate paint-heavy properties during scroll. */}
      <div className='flex flex-1 overflow-hidden'>
        <div
          className={`flex flex-col flex-1 overflow-y-auto transition-[margin-right] duration-200 ${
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
                  asChild
                >
                  <Link href='/billing'>View Plans</Link>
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
                {Array.from({ length: skeletonCount }).map((_, i) => (
                  <BranchCardSkeleton key={i} />
                ))}
              </div>
            ) : branches && branches.length > 0 ? (
              <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'>
                {branches.map((branch, idx) => (
                  <BranchCard
                    key={branch.id}
                    branch={branch}
                    isPrimary={idx === 0}
                    isSelected={selectedBranchId === branch.id}
                    isFirstCard={idx === 0}
                    onSelect={handleSelectBranch}
                  />
                ))}

                {/* Add Branch card — shown when under the plan limit */}
                {!atLimit && currentBusiness && (
                  <AddBranchCard onClick={() => setCreateSheetOpen(true)} />
                )}

                {/* Locked cards — one per slot above current plan limit */}
                {Array.from({ length: lockedCardCount }).map((_, i) => (
                  <LockedBranchCard key={i} nextPlan={nextPlanName!} />
                ))}
              </div>
            ) : (
              <div className='text-center py-16 rounded-xl border bg-card'>
                <Store className='w-10 h-10 text-muted-foreground mx-auto mb-3' />
                <p className='text-sm font-medium'>No branches yet</p>
                <p className='text-xs text-muted-foreground mt-1'>
                  Create your first branch to get started.
                </p>
                <Button
                  size='sm'
                  className='mt-4'
                  onClick={() => setCreateSheetOpen(true)}
                >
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
                  <Button size='sm' className='shrink-0' asChild>
                    <Link href='/billing'>Upgrade</Link>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Detail panel — DESKTOP only.
            Critical: gate on `!isMobile` (not just `hidden lg:flex`) so the
            panel doesn't mount in parallel with the mobile bottom sheet
            below `lg`. Two simultaneous mounts would mean two react-hook-form
            instances, two analytics subscribers, and double the effects. */}
        {!isMobile && isPanelOpen && selectedBranch && (
          <aside
            role='complementary'
            aria-label='Branch details'
            className='hidden lg:flex fixed right-0 top-0 bottom-0 w-96 border-l bg-background z-20 flex-col shadow-xl mt-14'
          >
            <BranchDetailPanel
              branch={selectedBranch}
              onClose={handleClosePanel}
            />
          </aside>
        )}
      </div>

      {/* Mobile + tablet portrait (< lg): bottom sheet
          Mounted at root so the sheet's open/close animations work cleanly. */}
      <Sheet
        open={isMobile && isPanelOpen}
        onOpenChange={(open) => {
          if (!open) handleClosePanel();
        }}
      >
        <SheetContent
          side='bottom'
          showCloseButton={false}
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
              onClose={handleClosePanel}
            />
          )}
        </SheetContent>
      </Sheet>

      {/* Create Branch Sheet */}
      {currentBusiness && (
        <CreateBranchSheet
          businessId={currentBusiness.id}
          open={createSheetOpen}
          onOpenChange={setCreateSheetOpen}
        />
      )}
    </div>
  );
}

// ─── Branch Card ──────────────────────────────────────────────────

interface BranchCardProps {
  branch: Branch;
  isPrimary: boolean;
  isSelected: boolean;
  /** First card in the grid — flagged for `priority` LCP loading. */
  isFirstCard: boolean;
  onSelect: (id: string) => void;
}

function BranchCardImpl({
  branch,
  isPrimary,
  isSelected,
  isFirstCard,
  onSelect,
}: BranchCardProps) {
  // Lazy-fetch this card's analytics only after it scrolls into view. This
  // avoids the N+1 fan-out where every card fires an analytics request on
  // first paint — particularly painful when the user has many branches.
  const cardRef = useRef<HTMLDivElement>(null);
  const [hasIntersected, setHasIntersected] = useState(false);

  useEffect(() => {
    if (hasIntersected || !cardRef.current) return;
    const el = cardRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasIntersected(true);
          observer.disconnect();
        }
      },
      // Pre-load slightly before entry so stats are populated by the time
      // the card hits the viewport.
      { rootMargin: '200px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasIntersected]);

  const { data: analytics } = useBranchAnalytics(branch.id, {
    enabled: hasIntersected,
    // Don't multiply N branches × focus events into N parallel requests —
    // the panel uses the default (true) for the actively-viewed branch.
    refetchOnWindowFocus: false,
  });

  const logoUrl = branch.logo_url;
  const handleClick = () => onSelect(branch.id);
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(branch.id);
    }
  };

  return (
    <div
      ref={cardRef}
      data-branch-id={branch.id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role='button'
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`${branch.name} — ${
        isSelected ? 'selected' : 'open details'
      }`}
      className={`relative rounded-xl border bg-card cursor-pointer transition-all overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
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
            // Above-the-fold first card → mark as priority so Next/Image
            // preloads it (improves LCP). Subsequent cards lazy-load.
            priority={isFirstCard}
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
              onSelect(branch.id);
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
            {/* Deep-link the QR codes page to this branch so the user lands
                on the right one. Client-side nav via next/link prefetches. */}
            <Link href={{ pathname: '/qr-codes', query: { branch: branch.id } }}>
              <QrCode className='w-3.5 h-3.5 mr-1.5' />
              View QR
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

const BranchCard = memo(BranchCardImpl);
BranchCard.displayName = 'BranchCard';

// ─── Add Branch Card ──────────────────────────────────────────────

function AddBranchCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className='rounded-xl border-2 border-dashed bg-card hover:border-primary/50 hover:bg-primary/5 transition-colors overflow-hidden cursor-pointer w-full text-left'
    >
      <div className='h-44 flex items-center justify-center'>
        <div className='w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center'>
          <Plus className='w-5 h-5 text-primary' />
        </div>
      </div>
      <div className='p-4 flex flex-col items-center text-center gap-1'>
        <p className='text-sm font-semibold'>Add Branch</p>
        <p className='text-xs text-muted-foreground'>
          Set up a new location for your business.
        </p>
      </div>
    </button>
  );
}

// ─── Locked "Add More Branches" Card ─────────────────────────────

function LockedBranchCard({ nextPlan }: { nextPlan: string }) {
  return (
    <Link href='/billing' className='block rounded-xl border bg-card overflow-hidden hover:border-primary/40 transition-colors'>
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
            Upgrade to {nextPlan} to unlock more branches.
          </p>
        </div>
        <div className='w-full flex items-center justify-center gap-1.5 text-xs font-medium text-primary'>
          <Crown className='w-3.5 h-3.5' />
          Upgrade to {nextPlan}
        </div>
      </div>
    </Link>
  );
}

// ─── Branch Card Skeleton ────────────────────────────────────────
// Mirrors `BranchCard`'s exact layout (image hero → title row → stats →
// footer) so its height is determined by the same padding + spacing as
// the real card, eliminating CLS when content lands. A plain `h-[380px]`
// box was visibly taller than the rendered cards (~338–358px), causing
// the grid to shift up by 20–40px per row on first paint.

function BranchCardSkeleton() {
  return (
    <div className='rounded-xl border bg-card overflow-hidden'>
      {/* Image hero — same `h-44` as the real card */}
      <Skeleton className='h-44 w-full rounded-none' />

      {/* Body — same `p-4 space-y-3` as the real card */}
      <div className='p-4 space-y-3'>
        {/* Name + status row */}
        <div className='space-y-2'>
          <div className='flex items-center gap-2'>
            <Skeleton className='w-2.5 h-2.5 rounded-full' />
            <Skeleton className='h-4 flex-1 max-w-[60%]' />
            <Skeleton className='h-4 w-12 rounded-full' />
          </div>
          <Skeleton className='h-3 w-3/4' />
        </div>

        {/* Stats row */}
        <div className='grid grid-cols-3 gap-2 py-1'>
          {[0, 1, 2].map((i) => (
            <div key={i} className='space-y-1'>
              <Skeleton className='h-4 w-full' />
              <Skeleton className='h-2.5 w-2/3' />
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className='flex items-center gap-2 pt-1 border-t'>
          <Skeleton className='h-8 flex-1' />
          <Skeleton className='h-8 w-20' />
        </div>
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
