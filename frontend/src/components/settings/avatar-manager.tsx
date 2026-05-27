'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useUser } from '@clerk/nextjs';
import { toast } from 'sonner';
import { User } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AvatarManager({ user }: { user: NonNullable<ReturnType<typeof useUser>['user']> }) {
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasImage = !!user.hasImage && user.imageUrl && !user.imageUrl.includes('gravatar');

  async function handleFile(file: File) {
    setUploading(true);
    try {
      await user.setProfileImage({ file });
      toast.success('Profile picture updated');
    } catch {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setRemoving(true);
    try {
      await user.setProfileImage({ file: null });
      toast.success('Profile picture removed');
    } catch {
      toast.error('Failed to remove image');
    } finally {
      setRemoving(false);
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) handleFile(file);
  }

  return (
    <div className='flex flex-col items-center gap-3 w-36 shrink-0'>
      {hasImage ? (
        <>
          <Image
            src={user.imageUrl}
            alt='Profile'
            width={112}
            height={112}
            className='w-28 h-28 rounded-xl object-cover border'
          />
          <div className='flex gap-2 w-full'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='flex-1 text-xs'
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? '…' : 'Change'}
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='flex-1 text-xs text-destructive hover:text-destructive'
              disabled={removing}
              onClick={handleRemove}
            >
              {removing ? '…' : 'Remove'}
            </Button>
          </div>
        </>
      ) : (
        <button
          type='button'
          onClick={() => inputRef.current?.click()}
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          className='w-28 h-28 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors cursor-pointer'
        >
          {uploading ? (
            <span className='text-xs'>Uploading…</span>
          ) : (
            <>
              <User className='w-6 h-6' />
              <span className='text-[10px] text-center leading-tight px-1'>
                Drop or click to upload
              </span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
