'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { lookupOrderByCode } from '@/lib/api/orders';
import { INAPP_LABELS } from '@/lib/constants';

interface OrderLookupProps {
  branchSlug: string;
  themeColor: string;
  lang?: string;
}

type ErrorKey = 'order_code_error' | 'order_not_found' | '';

export function OrderLookup({ branchSlug, themeColor, lang = 'en' }: OrderLookupProps) {
  const L = INAPP_LABELS[lang] ?? INAPP_LABELS['en'];
  const router = useRouter();
  const [code, setCode] = useState('');
  const [errorKey, setErrorKey] = useState<ErrorKey>('');
  const [loading, setLoading] = useState(false);

  // Clear error when lang switches so a stale English message doesn't linger
  useEffect(() => { setErrorKey(''); }, [lang]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 5) { setErrorKey('order_code_error'); return; }

    setLoading(true);
    setErrorKey('');
    try {
      const order = await lookupOrderByCode(trimmed);
      router.push(`/m/${branchSlug}/order/${order.id}`);
    } catch {
      setErrorKey('order_not_found');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleLookup} className='bg-white rounded-2xl p-4 shadow-sm'>
      <p className='text-sm font-medium text-gray-700 mb-2'>{L.track_your_order}</p>
      <div className='flex gap-2'>
        <input
          type='text'
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setErrorKey(''); }}
          placeholder='e.g. A7K29'
          maxLength={5}
          className='flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm font-mono tracking-widest uppercase focus:outline-none focus:ring-2'
          style={{ '--tw-ring-color': themeColor } as React.CSSProperties}
        />
        <button
          type='submit'
          disabled={loading || code.trim().length < 5}
          className='px-4 py-2 rounded-xl text-white text-sm font-medium disabled:opacity-50 transition-opacity'
          style={{ backgroundColor: themeColor }}
        >
          <Search className='w-4 h-4' />
        </button>
      </div>
      {errorKey && <p className='text-xs text-red-500 mt-1.5'>{L[errorKey]}</p>}
    </form>
  );
}
