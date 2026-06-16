'use client';

import { useState, useCallback, useEffect, Suspense } from 'react';
import { useClerk } from '@clerk/nextjs';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import {
  Check,
  QrCode,
  Globe,
  BarChart3,
  Smartphone,
  Shield,
  RefreshCcw,
  Lock,
  Star,
  Sprout,
  TrendingUp,
  Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SUBSCRIPTION_PLANS } from '@/lib/constants';
import { useCreateCheckout, getBillingStatus } from '@/lib/api/billing';
import { syncOwner } from '@/lib/api/auth';
import { openCheckout } from '@/lib/paddle';
import { toast } from 'sonner';

type BillingCycle = 'monthly' | 'annual';
type PlanKey = keyof typeof SUBSCRIPTION_PLANS;

const PRICE_IDS: Record<PlanKey, Record<BillingCycle, string>> = {
  starter: {
    monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_MONTHLY ?? '',
    annual: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_ANNUAL ?? '',
  },
  growth: {
    monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_MONTHLY ?? '',
    annual: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_ANNUAL ?? '',
  },
  pro: {
    monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY ?? '',
    annual: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_ANNUAL ?? '',
  },
};

// Annual price = 10 months billing (2 months free)
// Per-month display = annualPrice / 12
const getDisplayPrice = (
  plan: (typeof SUBSCRIPTION_PLANS)[PlanKey],
  cycle: BillingCycle,
) => (cycle === 'monthly' ? plan.price : +(plan.annualPrice / 12).toFixed(2));

const PLAN_META: Record<
  PlanKey,
  {
    icon: React.ElementType;
    iconClass: string;
    iconBg: string;
    desc: string;
    features: { label: string; soon?: boolean }[];
  }
> = {
  starter: {
    icon: Sprout,
    iconClass: 'text-primary',
    iconBg: 'bg-primary/10',
    desc: 'Best for small cafés and food stalls',
    features: [
      { label: '1 branch' },
      { label: '75 menu items' },
      { label: '3 languages' },
      { label: 'QR code generation' },
      { label: 'WhatsApp ordering' },
      { label: 'Analytics (7-day)' },
    ],
  },
  growth: {
    icon: TrendingUp,
    iconClass: 'text-amber-600',
    iconBg: 'bg-amber-100',
    desc: 'Perfect for growing restaurants',
    features: [
      { label: '3 branches' },
      { label: 'Unlimited menu items' },
      { label: '6 languages' },
      { label: 'QR code generation' },
      { label: 'WhatsApp ordering' },
      { label: 'In-app ordering & kitchen display' },
      { label: 'Advanced analytics' },
    ],
  },
  pro: {
    icon: Crown,
    iconClass: 'text-primary',
    iconBg: 'bg-primary/10',
    desc: 'For multi-location restaurant brands',
    features: [
      { label: '10 branches' },
      { label: 'Unlimited menu items' },
      { label: '6 languages' },
      { label: 'QR code generation' },
      { label: 'WhatsApp ordering' },
      { label: 'In-app ordering & kitchen display' },
      { label: 'Advanced analytics' },
      { label: 'White-label branding', soon: true },
      { label: 'Custom domains', soon: true },
      { label: 'Priority support' },
    ],
  },
};

const HERO_FEATURES = [
  {
    icon: QrCode,
    title: 'QR menus in minutes',
    desc: 'Generate and update QR menus instantly.',
  },
  {
    icon: Globe,
    title: "Speak every customer's language",
    desc: 'Support multiple languages effortlessly.',
  },
  {
    icon: BarChart3,
    title: 'Grow with powerful insights',
    desc: 'Track performance and improve daily.',
  },
  {
    icon: Smartphone,
    title: 'Works on any device',
    desc: 'No app. Just scan and order.',
  },
];

const TRUST_ITEMS = [
  {
    icon: Shield,
    title: 'Card required, not charged yet',
    desc: '14-day free trial on Growth',
  },
  {
    icon: RefreshCcw,
    title: 'Cancel anytime',
    desc: 'No lock-in',
  },
  {
    icon: Lock,
    title: 'Secure & safe',
    desc: 'Powered by Paddle',
  },
];

export default function SubscribePage() {
  return (
    <Suspense>
      <SubscribeContent />
    </Suspense>
  );
}

function SubscribeContent() {
  const searchParams = useSearchParams();
  const paramPlan = searchParams.get('plan') as PlanKey | null;
  const paramCycle = searchParams.get('cycle') as BillingCycle | null;

  const [cycle, setCycle] = useState<BillingCycle>(
    paramCycle === 'annual' ? 'annual' : 'monthly',
  );
  const [pendingPlan, setPendingPlan] = useState<PlanKey | null>(null);
  const checkout = useCreateCheckout();
  const { session } = useClerk();

  // Ensure the Owner row exists in our DB (idempotent — safe to call on every mount).
  // This covers the case where the user just completed Clerk sign-up and was
  // redirected here before POST /auth/me was ever called.
  useEffect(() => {
    syncOwner().catch(() => {
      // If it fails (e.g. network blip) the checkout call will fail too and
      // surface a proper error then. No need to block the UI here.
    });
  }, []);

  const handleChoosePlan = useCallback(
    async (plan: PlanKey) => {
      const priceId = PRICE_IDS[plan][cycle];
      if (!priceId) {
        toast.error('Price not configured. Please contact support.');
        return;
      }
      setPendingPlan(plan);
      try {
        const { transaction_id } = await checkout.mutateAsync(priceId);
        await openCheckout(transaction_id, async () => {
          // Poll our own DB until the Paddle webhook has flipped
          // `subscription_active` on the business row. Doing this against the
          // DB instead of Clerk session claims sidesteps the cookie/JWT
          // propagation delay that previously caused the middleware to bounce
          // users back to /subscribe even after a successful checkout.
          let active = false;
          for (let i = 0; i < 15; i++) {
            try {
              const s = await getBillingStatus();
              if (s.subscription_active) {
                active = true;
                break;
              }
            } catch {
              // network blip — keep polling
            }
            await new Promise((r) => setTimeout(r, 1000));
          }

          // Refresh the Clerk session so its cookie reflects the metadata
          // the webhook merged via the Clerk REST API. Middleware reads
          // claims from this cookie on the next navigation.
          try {
            await session?.reload();
          } catch {
            // best-effort
          }

          if (!active) {
            toast.error(
              "We couldn't confirm your subscription yet. If your payment went through, please refresh in a moment.",
            );
            setPendingPlan(null);
            return;
          }

          // Hard nav so middleware re-runs with the freshly-loaded cookie.
          window.location.href = '/onboarding';
        });
      } catch {
        /* handled by mutation */
      } finally {
        setPendingPlan(null);
      }
    },
    [cycle, checkout, session],
  );

  return (
    <div className='min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-background'>
      {/* ─────────────────── Left panel (cream + image) ─────────────────── */}
      <aside className='relative lg:w-[34%] shrink-0 overflow-hidden bg-amber-50 min-h-[260px] lg:min-h-0'>
        {/* Background image — full panel height incl. behind header */}
        <Image
          src='/assets/onboarding.png'
          alt='Restaurant with QR menu on table'
          fill
          className='object-cover object-center'
          priority
        />
        {/* Cream/white faded overlay: stronger on mobile (image is short and behind text),
            softer on desktop where the image has room to show through near the bottom. */}
        <div className='absolute inset-0 bg-amber-50/80 lg:bg-linear-to-b lg:from-amber-50 lg:via-amber-50/85 lg:to-amber-50/10' />

        {/* Foreground content */}
        <div className='relative z-10 flex flex-col h-full px-6 lg:px-10 py-5 lg:py-8'>
          {/* Logo (sits in the navbar row visually) */}
          <div className='flex items-center gap-2 mb-8 lg:mb-12'>
            <Image
              src='/snail.svg'
              alt=''
              width={32}
              height={32}
              priority
            />
            <span className='font-bold text-xl tracking-tight text-foreground'>
              Qorobi
            </span>
          </div>

          {/* Welcome eyebrow */}
          {/* Welcome badge with pulse glow */}
          <span className='self-start inline-flex items-center mb-4 px-3 py-1 rounded-full text-xs font-bold tracking-[0.15em] capitalize bg-amber-100 text-amber-700 border border-amber-300 shadow-[0_0_12px_2px_rgba(251,191,36,0.45)] animate-pulse'>
            Welcome to Qorobi
          </span>

          <h1 className='text-3xl xl:text-4xl font-bold text-foreground leading-tight mb-4 max-w-md'>
            Let&apos;s set up your restaurant for success
          </h1>

          {/* Hero description */}
          <p className='text-foreground/75 text-sm lg:text-base leading-relaxed mb-6 lg:mb-8 max-w-sm'>
            Create beautiful, multilingual QR menus, manage your branches, and
            serve every customer in their language — no app required.
          </p>

          {/* Feature list */}
          <div className='space-y-4 hidden lg:block'>
            {HERO_FEATURES.map((f) => (
              <div key={f.title} className='flex items-start gap-3'>
                <div className='shrink-0 h-10 w-10 rounded-lg bg-white/80 border border-amber-200/60 shadow-sm flex items-center justify-center'>
                  <f.icon className='h-5 w-5 text-primary' />
                </div>
                <div>
                  <p className='font-semibold text-sm text-foreground'>
                    {f.title}
                  </p>
                  <p className='text-xs text-muted-foreground'>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* ─────────────────── Right panel (pricing) ─────────────────── */}
      <main className='flex-1 flex flex-col min-h-0 bg-background'>
        {/* Right-side header */}
        <header className='shrink-0 flex items-center justify-end px-6 lg:px-10 h-14'>
          <div className='lg:flex items-center hidden gap-2 text-sm text-muted-foreground'>
            <Shield className='h-4 w-4' />
            <span>Secure payments by</span>
            <strong className='text-foreground font-semibold'>Paddle</strong>
          </div>
        </header>

        {/* Right-side body */}
        <div className='flex-1 flex flex-col min-h-0 overflow-y-auto lg:overflow-hidden px-6 lg:px-10 py-5 lg:py-6'>
          {/* Step + toggle row */}
          <div className='shrink-0 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 mb-4'>
            <div>
              <p className='text-xs font-bold text-primary uppercase tracking-widest mb-1'>
                Step 1 of 3
              </p>
              <h2 className='text-xl lg:text-2xl font-bold leading-tight'>
                Choose the right plan for your restaurant
              </h2>
              <p className='text-sm text-muted-foreground mt-1'>
                Start with a{' '}
                <span className='font-semibold text-primary'>
                  14-day free trial
                </span>{' '}
                on Growth. Cancel before you&apos;re charged.
              </p>
            </div>

            {/* Billing toggle */}
            <div className='flex items-center gap-1 rounded-full border bg-card p-1 self-start lg:self-auto shrink-0 shadow-sm'>
              {(['monthly', 'annual'] as BillingCycle[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCycle(c)}
                  className={cn(
                    'px-4 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center gap-2',
                    cycle === c
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {c === 'monthly' ? 'Monthly' : 'Annual'}
                  {c === 'annual' && (
                    <span
                      className={cn(
                        'text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none',
                        cycle === 'annual'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-amber-100 text-amber-700',
                      )}
                    >
                      2 months free
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Plan cards — equal height, aligned (cards stretch to match tallest) */}
          <div className='shrink-0 grid gap-4 sm:grid-cols-3'>
            {(Object.keys(SUBSCRIPTION_PLANS) as PlanKey[]).map((key) => {
              const plan = SUBSCRIPTION_PLANS[key];
              const meta = PLAN_META[key];
              const isGrowth = key === 'growth';
              const isPreSelected = paramPlan ? key === paramPlan : isGrowth;
              const displayPrice = getDisplayPrice(plan, cycle);
              const PlanIcon = meta.icon;

              return (
                <div
                  key={key}
                  className={cn(
                    'relative rounded-2xl border p-4 flex flex-col bg-card h-full',
                    isPreSelected
                      ? 'border-amber-400 shadow-lg ring-1 ring-amber-400/40 bg-linear-to-b from-amber-50/60 to-card'
                      : 'border-border',
                  )}
                >
                  {isPreSelected && (
                    <div className='absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap'>
                      <Badge className='bg-amber-400 text-amber-900 hover:bg-amber-400 gap-1 text-[10px] px-2 py-0.5 font-bold shadow-sm'>
                        <Star className='h-2.5 w-2.5 fill-amber-900' /> MOST
                        POPULAR
                      </Badge>
                    </div>
                  )}

                  {/* Icon */}
                  <div
                    className={cn(
                      'h-10 w-10 rounded-full flex items-center justify-center shrink-0 mb-3',
                      meta.iconBg,
                    )}
                  >
                    <PlanIcon className={cn('h-5 w-5', meta.iconClass)} />
                  </div>

                  {/* Name + description */}
                  <h3 className='font-bold text-lg mb-0.5'>{plan.name}</h3>
                  <p className='text-xs text-muted-foreground mb-3 leading-snug'>
                    {meta.desc}
                  </p>

                  {/* Price */}
                  <div className='flex items-baseline gap-1'>
                    <span className='text-3xl font-bold tracking-tight'>
                      ${displayPrice.toFixed(2)}
                    </span>
                    <span className='text-muted-foreground text-sm ml-0.5'>
                      /mo
                    </span>
                  </div>
                  {cycle === 'annual' ? (
                    <p className='text-[11px] text-muted-foreground mt-0.5'>
                      Billed ${plan.annualPrice}/year
                    </p>
                  ) : (
                    <div className='h-[14px]' />
                  )}

                  {/* Trial badge for Growth only — fixed-height slot so all cards align */}
                  <div className='mt-2 mb-3 h-[24px] flex items-center'>
                    {isGrowth && (
                      <Badge
                        variant='outline'
                        className='text-[11px] border-primary/40 text-primary bg-primary/5 px-2 py-0.5 font-semibold'
                      >
                        14-day free trial
                      </Badge>
                    )}
                  </div>

                  {/* Features — flex-1 so the card body fills, button stays pinned bottom */}
                  <ul className='space-y-1.5 mb-4 flex-1'>
                    {meta.features.map((f) => (
                      <li
                        key={f.label}
                        className='flex items-center gap-1.5 text-xs'
                      >
                        <Check
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isPreSelected ? 'text-amber-500' : 'text-primary',
                          )}
                        />
                        <span className='text-foreground'>{f.label}</span>
                        {f.soon && (
                          <span className='ml-0.5 text-[9px] font-semibold rounded-md bg-primary/10 text-primary px-1.5 py-0.5 leading-none whitespace-nowrap'>
                            Coming Soon
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {/* Action button — pinned to bottom via mt-auto + flex-1 above */}
                  <Button
                    onClick={() => handleChoosePlan(key)}
                    disabled={pendingPlan !== null}
                    variant={isPreSelected ? 'default' : 'outline'}
                    className={cn(
                      'w-full h-9 text-sm font-semibold',
                      isPreSelected &&
                        'bg-amber-500 hover:bg-amber-600 text-white border-0',
                    )}
                  >
                    {pendingPlan === key
                      ? 'Processing…'
                      : isGrowth
                        ? 'Start Free Trial'
                        : `Choose ${plan.name}`}
                  </Button>
                  {/* Reserved-height slot for Growth's helper text so all cards stay aligned */}
                  <div className='h-[18px] mt-1.5 flex items-start justify-center'>
                    {isGrowth && (
                      <p className='text-[11px] text-muted-foreground leading-none'>
                        Cancel anytime before trial ends
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Trust bar — fills remaining vertical space, 3 cols */}
          <div className='flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t items-center min-h-0'>
            {TRUST_ITEMS.map((item) => (
              <div
                key={item.title}
                className='flex items-center gap-3 justify-center sm:justify-start'
              >
                <div className='shrink-0 h-10 w-10 rounded-full bg-muted flex items-center justify-center'>
                  <item.icon className='h-5 w-5 text-muted-foreground' />
                </div>
                <div className='leading-tight'>
                  <p className='text-sm font-semibold text-foreground'>
                    {item.title}
                  </p>
                  <p className='text-xs text-muted-foreground mt-0.5'>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Legal links */}
          <div className='flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 pb-4'>
            <p className='text-[11px] text-muted-foreground w-full text-center'>By subscribing you agree to our</p>
            {[
              { label: 'Terms of Service', href: 'https://qorobi-landing.vercel.app/terms' },
              { label: 'Privacy Policy', href: 'https://qorobi-landing.vercel.app/privacy' },
              { label: 'Refund Policy', href: 'https://qorobi-landing.vercel.app/refund' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                target='_blank'
                rel='noopener noreferrer'
                className='text-[11px] text-muted-foreground transition-colors hover:text-foreground'
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
