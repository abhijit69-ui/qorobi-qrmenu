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
import { CartControls } from '@/components/public-menu/cart-controls';
import { ActiveOrdersBanner } from '@/components/public-menu/active-orders-banner';
import { OrderLookup } from '@/components/public-menu/order-lookup';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string; preview?: string; t?: string }>;
}

export async function generateViewport({ params }: PageProps): Promise<Viewport> {
  const { slug } = await params;
  const branch = await getPublicBranch(slug);
  return { themeColor: branch?.theme_color ?? '#000000' };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const branch = await getPublicBranch(slug);
  if (!branch) return { title: 'Menu' };
  return {
    title: `${branch.name} — Menu`,
    description: `Browse the menu at ${branch.name}`,
    openGraph: { title: `${branch.name} — Menu`, description: `Browse the menu at ${branch.name}` },
  };
}

export default async function PublicMenuPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { lang = 'en', preview, t } = await searchParams;
  const isPreview = preview === '1';

  const [branch, menu] = await Promise.all([
    getPublicBranch(slug),
    getPublicMenu(slug, lang, isPreview),
  ]);

  if (!branch || !menu) notFound();

  const categories = menu.filter((cat) => cat.items.length > 0);

  const hex = branch.theme_color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const headerTextClass = luminance > 0.6 ? 'text-gray-900' : 'text-white';
  const headerSubTextClass = luminance > 0.6 ? 'text-gray-600' : 'text-white/70';

  return (
    <AnalyticsProvider branchId={branch.id} language={lang}>
      {/* CartControls initializes the cart store with the branch slug and renders FAB + sheet */}
      {branch.ordering_enabled && (
        <CartControls
          branchId={branch.id}
          branchSlug={slug}
          currency={branch.currency}
          themeColor={branch.theme_color}
          initialTableNumber={t ?? ''}
        />
      )}

      <div className='min-h-screen bg-gray-50'>
        {/* Header */}
        <header className='sticky top-0 z-30 shadow-sm' style={{ backgroundColor: branch.theme_color }}>
          <div className='max-w-lg mx-auto px-4 pt-4 pb-2'>
            <div className='flex items-center justify-between mb-3'>
              <div className='flex items-center gap-3'>
                {branch.logo_url ? (
                  <div className='relative w-10 h-10 rounded-full overflow-hidden bg-white/20 shrink-0'>
                    <Image src={branch.logo_url} alt={branch.name} fill sizes='40px' className='object-cover' priority />
                  </div>
                ) : (
                  <div className='w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0'>
                    <span className={`${headerTextClass} font-bold text-lg`}>{branch.name[0]}</span>
                  </div>
                )}
                <div>
                  <h1 className={`${headerTextClass} font-bold text-base leading-tight`}>{branch.name}</h1>
                  {branch.address && <p className={`${headerSubTextClass} text-xs`}>{branch.address}</p>}
                </div>
              </div>
            </div>
            <Suspense>
              <LanguageSwitcher currentLang={lang} />
            </Suspense>
          </div>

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
        <main className='max-w-lg mx-auto px-4 py-6 space-y-8 pb-28'>
          {branch.ordering_enabled && (
            <ActiveOrdersBanner branchSlug={slug} themeColor={branch.theme_color} />
          )}
          {branch.ordering_enabled && (
            <OrderLookup branchSlug={slug} themeColor={branch.theme_color} />
          )}
          {categories.length === 0 ? (
            <div className='text-center py-20'>
              <p className='text-4xl mb-4'>🍽️</p>
              <p className='text-gray-500 font-medium'>Menu is being prepared</p>
              <p className='text-gray-400 text-sm mt-1'>Check back soon!</p>
            </div>
          ) : (
            categories.map((category) => (
              <section key={category.id} id={`category-${category.id}`} className='scroll-mt-32'>
                <h2 className='text-base font-bold text-gray-900 mb-3 px-1'>{category.name}</h2>
                <div className='space-y-3'>
                  {category.items.map((item, idx) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      currency={branch.currency}
                      themeColor={branch.theme_color}
                      priority={idx < 3}
                      orderingEnabled={branch.ordering_enabled}
                    />
                  ))}
                </div>
              </section>
            ))
          )}

          <footer className='text-center pt-6 pb-4 space-y-1'>
            <p className='text-xs text-gray-300'>
              Updated {new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </p>
            {!branch.white_label && (
              <p className='text-xs text-gray-400'>
                Powered by{' '}
                <a href='https://qorobi-landing.vercel.app' target='_blank' rel='noopener noreferrer' className='font-semibold text-gray-500 hover:text-gray-700 transition-colors'>
                  Qorobi
                </a>
              </p>
            )}
          </footer>
        </main>
      </div>
    </AnalyticsProvider>
  );
}
