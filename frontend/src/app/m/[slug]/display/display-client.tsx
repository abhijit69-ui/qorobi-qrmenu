'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { Pause, Play } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { PublicBranch, PublicCategory, PublicMenuItem } from '@/types/public-menu';

const CYCLE_INTERVAL_MS = 10000;
const DEALS_SLIDE_ID = '__deals__';

interface DisplayClientProps {
  branch: PublicBranch;
  categories: PublicCategory[];
}

// ─── Slide wrapper — absolute, fills parent, crossfades in/out ────

function Slide({ visible, children }: { visible: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`absolute inset-0 transition-opacity duration-700 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      {children}
    </div>
  );
}

// ─── TV item card — large typography, deal-aware ──────────────────

function TVItemCard({
  item,
  themeColor,
  currency,
}: {
  item: PublicMenuItem;
  themeColor: string;
  currency: string;
}) {
  const effectivePrice =
    item.deal_active && item.deal_price != null ? item.deal_price : item.price;

  return (
    <div className='bg-gray-900 rounded-3xl overflow-hidden flex flex-col border border-white/10 min-h-0'>
      {item.image_url ? (
        <div className='relative w-full flex-5 min-h-0'>
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes='(max-width: 1280px) 50vw, 33vw'
            className='object-cover'
          />
          {item.deal_active && item.deal_label && (
            <span className='absolute top-3 left-3 bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded-full shadow-lg'>
              {item.deal_label}
            </span>
          )}
        </div>
      ) : (
        <div className='flex-5 min-h-0 flex items-center justify-center bg-gray-800 text-6xl'>
          🍽️
        </div>
      )}
      <div className='flex-3 p-5 flex flex-col justify-between min-h-0 gap-2'>
        <p className='text-white font-bold text-3xl xl:text-4xl leading-tight line-clamp-2'>
          {item.name}
        </p>
        <div>
          {item.deal_active && item.deal_price != null && (
            <p className='text-white/40 line-through text-xl'>
              {formatCurrency(item.price, currency)}
            </p>
          )}
          <p
            className='font-black text-4xl xl:text-5xl leading-none'
            style={{ color: item.deal_active && item.deal_price != null ? '#fb923c' : themeColor }}
          >
            {formatCurrency(effectivePrice, currency)}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Category slide ───────────────────────────────────────────────

function CategorySlide({
  category,
  branch,
}: {
  category: PublicCategory;
  branch: PublicBranch;
}) {
  // Show max 6 items on TV — beyond that the cards become too small to read
  const visible = category.items.filter((i) => i.is_available).slice(0, 6);

  const gridCols =
    visible.length <= 2
      ? 'grid-cols-2'
      : visible.length === 3
      ? 'grid-cols-3'
      : visible.length === 4
      ? 'grid-cols-2 2xl:grid-cols-4'
      : 'grid-cols-3'; // 5–6

  return (
    <div className='h-full flex flex-col px-10 py-8 xl:px-14 xl:py-10 gap-6'>
      <h2 className='text-5xl xl:text-6xl font-black text-white shrink-0 pb-4 border-b border-white/20 leading-tight line-clamp-1'>
        {category.name}
      </h2>
      <div className={`flex-1 grid gap-5 xl:gap-6 min-h-0 ${gridCols}`}>
        {visible.map((item) => (
          <TVItemCard
            key={item.id}
            item={item}
            themeColor={branch.theme_color}
            currency={branch.currency}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Deal hero card — landscape layout, large ─────────────────────

function DealHeroCard({
  item,
  branch,
}: {
  item: PublicMenuItem;
  branch: PublicBranch;
}) {
  return (
    <div className='bg-gray-900 rounded-3xl overflow-hidden flex border border-orange-500/40 min-h-0'>
      {item.image_url && (
        <div className='relative w-2/5 shrink-0'>
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes='40vw'
            className='object-cover'
          />
        </div>
      )}
      <div className='flex-1 p-6 xl:p-8 flex flex-col justify-between min-h-0 gap-3'>
        {item.deal_label && (
          <span className='self-start bg-orange-500 text-white text-sm xl:text-base font-bold px-4 py-1.5 rounded-full'>
            {item.deal_label}
          </span>
        )}
        <p className='text-white font-bold text-3xl xl:text-4xl leading-tight line-clamp-3'>
          {item.name}
        </p>
        <div>
          <p className='text-white/40 line-through text-xl xl:text-2xl'>
            {formatCurrency(item.price, branch.currency)}
          </p>
          <p className='font-black text-5xl xl:text-6xl text-orange-400 leading-none'>
            {formatCurrency(item.deal_price!, branch.currency)}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Deals hero slide ─────────────────────────────────────────────

function DealsSlide({
  items,
  branch,
}: {
  items: PublicMenuItem[];
  branch: PublicBranch;
}) {
  const visible = items.slice(0, 6);

  const gridCols =
    visible.length <= 2
      ? 'grid-cols-2'
      : visible.length === 3
      ? 'grid-cols-3'
      : visible.length === 4
      ? 'grid-cols-2 2xl:grid-cols-4'
      : 'grid-cols-2 2xl:grid-cols-3'; // 5–6

  return (
    <div className='h-full flex flex-col px-10 py-8 xl:px-14 xl:py-10 gap-6'>
      <div className='shrink-0 pb-4 border-b border-orange-500/40'>
        <h2 className='text-5xl xl:text-6xl font-black text-orange-400 leading-tight'>
          Today&apos;s Deals
        </h2>
        <p className='text-white/50 text-xl mt-1'>Special prices — limited time</p>
      </div>
      <div className={`flex-1 grid gap-5 xl:gap-6 min-h-0 ${gridCols}`}>
        {visible.map((item) => (
          <DealHeroCard key={item.id} item={item} branch={branch} />
        ))}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────

export function DisplayClient({ branch, categories }: DisplayClientProps) {
  // Collect all available deal items across categories
  const dealItems = categories.flatMap((c) =>
    c.items.filter((i) => i.is_available && i.deal_active && i.deal_price != null),
  );

  // Build the ordered slide IDs: deals first (if any), then categories
  const slideIds: string[] = [
    ...(dealItems.length > 0 ? [DEALS_SLIDE_ID] : []),
    ...categories.map((c) => c.id),
  ];

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const advance = useCallback(() => {
    setActiveIdx((prev) => (prev + 1) % slideIds.length);
  }, [slideIds.length]);

  useEffect(() => {
    if (paused || slideIds.length <= 1) return;
    timerRef.current = setTimeout(advance, CYCLE_INTERVAL_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [activeIdx, paused, advance, slideIds.length]);

  // Theme color contrast helpers
  const hex = branch.theme_color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const onBrand = luminance > 0.6 ? 'text-gray-900' : 'text-white';
  const onBrandMuted = luminance > 0.6 ? 'text-gray-600' : 'text-white/70';

  const activeSlideId = slideIds[activeIdx];

  return (
    <div className='fixed inset-0 bg-gray-950 text-white overflow-hidden flex flex-col'>

      {/* ── Header — thin, 64px ── */}
      <header
        className='shrink-0 h-16 flex items-center justify-between px-8'
        style={{ backgroundColor: branch.theme_color }}
      >
        <div className='flex items-center gap-4'>
          {branch.logo_url ? (
            <div className='relative w-10 h-10 rounded-full overflow-hidden bg-white/20 shrink-0'>
              <Image
                src={branch.logo_url}
                alt={branch.name}
                fill
                sizes='40px'
                className='object-cover'
                priority
              />
            </div>
          ) : (
            <div className='w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0'>
              <span className={`${onBrand} font-bold text-xl`}>{branch.name[0]}</span>
            </div>
          )}
          <h1 className={`${onBrand} font-bold text-2xl leading-tight`}>{branch.name}</h1>
        </div>

        <button
          onClick={() => setPaused((p) => !p)}
          className={`${onBrandMuted} hover:${onBrand} transition-colors p-2 rounded-full hover:bg-white/10`}
          aria-label={paused ? 'Resume auto-advance' : 'Pause auto-advance'}
        >
          {paused ? <Play className='w-5 h-5' /> : <Pause className='w-5 h-5' />}
        </button>
      </header>

      {/* ── Category tabs — 48px ── */}
      {slideIds.length > 1 && (
        <nav
          className='shrink-0 h-12 flex items-center gap-1 px-6 overflow-x-auto scrollbar-none'
          style={{ backgroundColor: branch.theme_color + 'cc' }}
        >
          {slideIds.map((id, idx) => {
            const isDeals = id === DEALS_SLIDE_ID;
            const cat = isDeals ? null : categories.find((c) => c.id === id);
            return (
              <button
                key={id}
                onClick={() => {
                  setActiveIdx(idx);
                  setPaused(true);
                }}
                className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                  idx === activeIdx
                    ? 'bg-white text-gray-900'
                    : `${onBrandMuted} hover:bg-white/20`
                }`}
              >
                {isDeals ? '⚡ Deals' : cat?.name ?? ''}
              </button>
            );
          })}
        </nav>
      )}

      {/* ── Slide container — fills remaining space ── */}
      <main className='relative flex-1 overflow-hidden'>
        {dealItems.length > 0 && (
          <Slide visible={activeSlideId === DEALS_SLIDE_ID}>
            <DealsSlide items={dealItems} branch={branch} />
          </Slide>
        )}
        {categories.map((cat) => (
          <Slide key={cat.id} visible={activeSlideId === cat.id}>
            <CategorySlide category={cat} branch={branch} />
          </Slide>
        ))}
      </main>

      {/* ── Progress bar ── */}
      {!paused && slideIds.length > 1 && (
        <div className='shrink-0 h-1 bg-white/10'>
          <div
            key={activeSlideId}
            className='h-full'
            style={{
              backgroundColor:
                activeSlideId === DEALS_SLIDE_ID ? '#fb923c' : branch.theme_color,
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
