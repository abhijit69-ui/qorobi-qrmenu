// src/app/m/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import type { Metadata, Viewport } from 'next';
import { getPublicMenu, getPublicBranch } from '@/lib/api/public-menu';
import { CategoryNav } from '@/components/public-menu/category-nav';

import { AnalyticsProvider } from '@/components/public-menu/analytics-provider';
import { LanguageSwitcher } from '@/components/public-menu/language-switcher';
import { MenuItemCard } from '@/components/public-menu/menu-item-card';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string; preview?: string }>;
}

// Generate viewport with dynamic theme color
export async function generateViewport({
  params,
}: PageProps): Promise<Viewport> {
  const { slug } = await params;
  const branch = await getPublicBranch(slug);
  return { themeColor: branch?.theme_color ?? '#000000' };
}

// Generate metadata for SEO and link previews
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const branch = await getPublicBranch(slug);
  if (!branch) return { title: 'Menu' };

  return {
    title: `${branch.name} — Menu`,
    description: `Browse the menu at ${branch.name}`,
    openGraph: {
      title: `${branch.name} — Menu`,
      description: `Browse the menu at ${branch.name}`,
    },
  };
}

export default async function PublicMenuPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const { lang = 'en', preview } = await searchParams;
  const isPreview = preview === '1';

  // Both fetches happen in parallel — ISR cached
  const [branch, menu] = await Promise.all([
    getPublicBranch(slug),
    getPublicMenu(slug, lang, isPreview),
  ]);

  if (!branch || !menu) notFound();

  // Filter out empty categories for cleaner display
  const categories = menu.filter((cat) => cat.items.length > 0);

  return (
    <AnalyticsProvider branchId={branch.id} language={lang}>
      <div className='min-h-screen bg-gray-50'>
        {/* Header */}
        <header
          className='sticky top-0 z-30 shadow-sm'
          style={{ backgroundColor: branch.theme_color }}
        >
          <div className='max-w-lg mx-auto px-4 pt-4 pb-2'>
            <div className='flex items-center justify-between mb-3'>
              {/* Logo + Name */}
              <div className='flex items-center gap-3'>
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
                    <span className='text-white font-bold text-lg'>
                      {branch.name[0]}
                    </span>
                  </div>
                )}
                <div>
                  <h1 className='text-white font-bold text-base leading-tight'>
                    {branch.name}
                  </h1>
                  {branch.address && (
                    <p className='text-white/70 text-xs'>{branch.address}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Language switcher */}
            <Suspense>
              <LanguageSwitcher currentLang={lang} />
            </Suspense>
          </div>

          {/* Sticky category nav pills */}
          {categories.length > 1 && (
            <div className='bg-white border-b'>
              <CategoryNav
                categories={categories.map((c) => ({ id: c.id, name: c.name }))}
                themeColor={branch.theme_color}
              />
            </div>
          )}
        </header>

        {/* Menu content */}
        <main className='max-w-lg mx-auto px-4 py-6 space-y-8'>
          {categories.length === 0 ? (
            <div className='text-center py-20'>
              <p className='text-4xl mb-4'>🍽️</p>
              <p className='text-gray-500 font-medium'>
                Menu is being prepared
              </p>
              <p className='text-gray-400 text-sm mt-1'>Check back soon!</p>
            </div>
          ) : (
            categories.map((category) => (
              <section
                key={category.id}
                id={`category-${category.id}`}
                className='scroll-mt-32'
              >
                <h2 className='text-base font-bold text-gray-900 mb-3 px-1'>
                  {category.name}
                </h2>
                <div className='space-y-3'>
                  {category.items.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      currency={branch.currency}
                      themeColor={branch.theme_color}
                    />
                  ))}
                </div>
              </section>
            ))
          )}

          {/* Footer */}
          <footer className='text-center pt-6 pb-4'>
            <p className='text-xs text-gray-400'>
              Powered by{' '}
              <span className='font-semibold text-gray-500'>Qorobi</span>
            </p>
          </footer>
        </main>
      </div>
    </AnalyticsProvider>
  );
}
