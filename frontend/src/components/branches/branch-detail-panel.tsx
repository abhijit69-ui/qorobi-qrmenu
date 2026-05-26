'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUpdateBranch } from '@/hooks/use-businesses';
import { BranchOverviewTab } from '@/components/branches/branch-overview-tab';
import { BranchSettingsForm } from '@/components/branches/branch-settings-form';
import type { Branch } from '@/types/api';

interface BranchDetailPanelProps {
  branch: Branch;
  onClose: () => void;
}

/**
 * Thin orchestrator for the branch detail experience. Splits into three
 * concerns that are each self-contained:
 *   • {@link BranchOverviewTab}    — info rows, performance, QR link, logo uploader
 *   • {@link BranchSettingsForm}   — RHF + zod form for editable fields
 *   • {@link BranchLogoUploader}   — deferred Cloudinary upload (rendered inside Overview)
 *
 * The orchestrator itself owns:
 *   • Panel header (color dot + name + active badge + close)
 *   • Optimistic `isActive` state, since the header reads it live and the
 *     settings toggle drives it.
 *   • The "disable branch" confirmation AlertDialog, which gates the
 *     Active → Inactive direction (re-enable stays one-click).
 *   • The Tabs shell (uncontrolled — preserves original behavior of
 *     defaulting to Overview each time the panel mounts).
 */
export function BranchDetailPanel({ branch, onClose }: BranchDetailPanelProps) {
  // Mutation just for the is_active toggle. Logo + general settings each own
  // their own mutation instances inside their respective components — keeps
  // pending states scoped (e.g. the settings Save spinner won't spin just
  // because someone toggled Active).
  const updateBranchMut = useUpdateBranch(branch.business_id);

  // is_active is a live toggle — save on change, with optimistic local state
  // and rollback on error (refetch corrects either way).
  //
  // Disabling a branch makes the public menu return 404 to anyone scanning
  // the QR (see backend `public.py`), so we gate that direction behind an
  // AlertDialog. Re-enabling stays one-click.
  const [isActive, setIsActive] = useState(branch.is_active);
  const [confirmDisableOpen, setConfirmDisableOpen] = useState(false);

  // Active tab is controlled (rather than `defaultValue='overview'`) so the
  // user's tab choice survives branch switches — switching from one branch
  // to another keeps you on Settings if that's where you were. Resets to
  // Overview only when the panel itself unmounts (selection cleared).
  const [activeTab, setActiveTab] = useState<'overview' | 'settings'>(
    'overview',
  );

  // Move focus into the panel when it first opens so keyboard / screen-reader
  // users land here instead of staying on the card they just activated.
  // Empty deps array on purpose — this should fire once per panel "session"
  // (i.e. on mount), not on every branch switch while the panel stays open
  // (which would yank focus away from a settings field mid-edit).
  // The mobile bottom-sheet variant gets focus management for free via
  // Radix Dialog, but it's harmless to focus the same button there too.
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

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
          ref={closeButtonRef}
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
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'overview' | 'settings')}
        >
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
            <BranchOverviewTab branch={branch} isActive={isActive} />
          </TabsContent>

          {/* ════ Settings Tab ════ */}
          <TabsContent value='settings' className='p-5 space-y-4 mt-0'>
            <BranchSettingsForm
              branch={branch}
              isActive={isActive}
              onToggleActive={handleToggleActive}
              isTogglingActive={updateBranchMut.isPending}
            />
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
              Customers scanning the QR for <strong>{branch.name}</strong> will
              see &ldquo;Menu not found&rdquo; until you re-enable it. Your
              menu data, analytics and QR code are preserved — this only takes
              the public menu offline.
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
