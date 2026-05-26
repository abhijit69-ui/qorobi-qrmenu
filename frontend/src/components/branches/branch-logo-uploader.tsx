'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useUpdateBranch, useUploadBranchLogo } from '@/hooks/use-businesses';
import type { Branch } from '@/types/api';

interface BranchLogoUploaderProps {
  branch: Branch;
}

/**
 * Branch logo widget with deferred upload semantics: file is staged locally
 * (object URL preview) and only sent to Cloudinary when the user clicks Save.
 *
 * Owns its own `useUpdateBranch` for the "clear existing logo" path
 * (PATCH logo_url: null) so this concern is fully self-contained — the
 * panel orchestrator doesn't need to thread mutations through props.
 */
export function BranchLogoUploader({ branch }: BranchLogoUploaderProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(branch.logo_url);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadLogoMut = useUploadBranchLogo(branch.business_id);
  const updateBranchMut = useUpdateBranch(branch.business_id);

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

  return (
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
          {isSavingLogo && <Loader2 className='w-3 h-3 animate-spin mr-1' />}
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
            <p className='text-xs text-muted-foreground'>Click to upload</p>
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
  );
}
