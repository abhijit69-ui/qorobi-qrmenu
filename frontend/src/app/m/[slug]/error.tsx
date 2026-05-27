'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function MenuError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className='flex flex-col items-center justify-center min-h-screen gap-4 p-4'>
      <AlertTriangle className='h-10 w-10 text-red-500' />
      <h2 className='text-lg font-semibold'>Unable to load menu</h2>
      <p className='text-sm text-gray-500 text-center'>
        {error.message || 'An unexpected error occurred.'}
      </p>
      <button
        onClick={reset}
        className='px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50'
      >
        Try again
      </button>
    </div>
  );
}
