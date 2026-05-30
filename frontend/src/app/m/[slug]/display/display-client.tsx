'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { Pause, Play } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { PublicBranch, PublicCategory } from '@/types/public-menu';

const CYCLE_INTERVAL_MS = 8000;

interface DisplayClientProps {
  branch: PublicBranch;
  categories: PublicCategory[];
}

export function DisplayClient({ branch, categories }: DisplayClientProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollTo = useCallback((idx: number) => {
    sectionRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveIdx(idx);
  }, []);

  const advance = useCallback(() => {
    setActiveIdx((prev) => {
      const next = (prev + 1) % categories.length;
      sectionRefs.current[next]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return next;
    });
  }, [categories.length]);

  useEffect(() => {
    if (paused || categories.length <= 1) return;
    timerRef.current = setTimeout(advance, CYCLE_INTERVAL_MS);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [activeIdx, paused, advance, categories.length]);

  const hex = branch.theme_color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const onBrand = luminance > 0.6 ? 'text-gray-900' : 'text-white';
  const onBrandMuted = luminance > 0.6 ? 'text-gray-600' : 'text-white/70';

  return (
    <div className='min-h-screen bg-gray-950 text-white flex flex-col'>
      {/* ── Header ── */}
      <header
        className='shrink-0 px-8 py-5 flex items-center justify-between'
        style={{ backgroundColor: branch.theme_color }}
      >
        <div className='flex items-center gap-4'>
          {branch.logo_url ? (
            <div className='relative w-14 h-14 rounded-full overflow-hidden bg-white/20 shrink-0'>
              <Image src={branch.logo_url} alt={branch.name} fill sizes='56px' className='object-cover' priority />
            </div>
          ) : (
            <div className='w-14 h-14 rounded-full bg-white/20 flex items-center justify-center shrink-0'>
              <span className={`${onBrand} font-bold text-2xl`}>{branch.name[0]}</span>
            </div>
          )}
          <div>
            <h1 className={`${onBrand} font-bold text-3xl leading-tight`}>{branch.name}</h1>
            {branch.address && <p className={`${onBrandMuted} text-sm mt-0.5`}>{branch.address}</p>}
          </div>
        </div>

        {/* Pause / Play */}
        <button
          onClick={() => setPaused((p) => !p)}
          className={`${onBrandMuted} hover:${onBrand} transition-colors p-2 rounded-full hover:bg-white/10`}
          aria-label={paused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
        >
          {paused ? <Play className='w-6 h-6' /> : <Pause className='w-6 h-6' />}
        </button>
      </header>

      {/* ── Category tabs ── */}
      {categories.length > 1 && (
        <nav
          className='shrink-0 flex gap-1 px-6 py-3 overflow-x-auto scrollbar-none border-b border-white/10'
          style={{ backgroundColor: branch.theme_color + 'cc' }}
        >
          {categories.map((cat, idx) => (
            <button
              key={cat.id}
              onClick={() => { scrollTo(idx); setPaused(true); }}
              className={`shrink-0 px-5 py-2 rounded-full text-sm font-semibold transition-colors ${
                idx === activeIdx
                  ? 'bg-white text-gray-900'
                  : `${onBrandMuted} hover:bg-white/20`
              }`}
            >
              {cat.name}
            </button>
          ))}
        </nav>
      )}

      {/* ── Menu content ── */}
      <main className='flex-1 overflow-y-auto px-8 py-8 space-y-12'>
        {categories.map((category, idx) => (
          <section
            key={category.id}
            ref={(el) => { sectionRefs.current[idx] = el; }}
            className='scroll-mt-4'
          >
            <h2 className='text-2xl font-bold text-white mb-6 pb-3 border-b border-white/10'>
              {category.name}
            </h2>
            <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5'>
              {category.items.map((item) => (
                <div
                  key={item.id}
                  className='bg-gray-900 rounded-2xl overflow-hidden flex flex-col border border-white/5'
                >
                  {item.image_url && (
                    <div className='relative w-full h-44 shrink-0'>
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        sizes='(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw'
                        className='object-cover'
                      />
                    </div>
                  )}
                  <div className='p-4 flex flex-col flex-1 gap-2'>
                    <p className='text-white font-semibold text-lg leading-snug line-clamp-2'>
                      {item.name}
                    </p>
                    {item.description && (
                      <p className='text-gray-400 text-sm line-clamp-2 flex-1'>
                        {item.description}
                      </p>
                    )}
                    <p
                      className='text-xl font-bold mt-auto'
                      style={{ color: branch.theme_color }}
                    >
                      {formatCurrency(item.price, branch.currency)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>

      {/* ── Progress bar ── */}
      {!paused && categories.length > 1 && (
        <div className='shrink-0 h-1 bg-white/10'>
          <div
            key={activeIdx}
            className='h-full'
            style={{
              backgroundColor: branch.theme_color,
              animation: `grow ${CYCLE_INTERVAL_MS}ms linear forwards`,
            }}
          />
        </div>
      )}

      <style>{`
        @keyframes grow { from { width: 0% } to { width: 100% } }
        .scrollbar-none { scrollbar-width: none; }
        .scrollbar-none::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
