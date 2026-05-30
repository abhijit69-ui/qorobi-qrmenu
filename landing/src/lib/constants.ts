export const SITE = {
  name: 'Qorobi',
  tagline: 'The QR menu built for modern restaurants',
  description:
    'Multilingual QR menus, real-time ordering, and kitchen management — no app required. Built for restaurants in Southeast Asia.',
  url: 'https://qorobi-landing.vercel.app', // TODO: update to https://qorobi.com after domain purchase
  appUrl: 'https://qorobi.vercel.app', // TODO: update to https://app.qorobi.com after domain purchase
  email: 'support.qorobi@gmail.com',
  twitter: '@qorobi',
  instagram: '@hi.qorobi',
  facebook: 'Qorobi',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61590725841484',
  instagramUrl: 'https://www.instagram.com/hi.qorobi?igsh=MTNicnRraGUzdzA3OQ==',
};

export const NAV_LINKS = [
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'FAQ', href: '/#faq' },
];

export const PLANS = [
  {
    key: 'starter',
    name: 'Starter',
    monthlyPrice: 9,
    annualPrice: 90,
    description: 'Perfect for a single-location café or food stall.',
    branches: 1,
    items: 75,
    languages: 3,
    features: [
      'QR menu generation',
      '1 branch',
      'Up to 75 menu items',
      '3 languages',
      'Basic analytics',
    ],
    cta: 'Get Starter',
    priceIdMonthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_MONTHLY ?? '',
    priceIdAnnual: process.env.NEXT_PUBLIC_PADDLE_PRICE_STARTER_ANNUAL ?? '',
    highlighted: false,
    badge: undefined,
  },
  {
    key: 'growth',
    name: 'Growth',
    monthlyPrice: 19,
    annualPrice: 190,
    description: 'For growing restaurants that want ordering and analytics.',
    branches: 3,
    items: -1, // unlimited
    languages: 6,
    trial: true,
    features: [
      'Everything in Starter',
      'Up to 3 branches',
      'Unlimited menu items',
      'All 6 languages',
      'Real-time ordering system',
      'Kitchen display',
      'Cashier dashboard',
      'Advanced analytics',
    ],
    cta: 'Start Free Trial',
    badge: '14-day free trial',
    priceIdMonthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_MONTHLY ?? '',
    priceIdAnnual: process.env.NEXT_PUBLIC_PADDLE_PRICE_GROWTH_ANNUAL ?? '',
    highlighted: true,
  },
  {
    key: 'pro',
    name: 'Pro',
    monthlyPrice: 29,
    annualPrice: 290,
    description: 'For multi-location restaurant groups.',
    branches: 10,
    items: -1,
    languages: 6,
    features: [
      'Everything in Growth',
      'Up to 10 branches',
      'White-label branding',
      'Advanced analytics',
    ],
    cta: 'Get Pro',
    badge: undefined,
    priceIdMonthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY ?? '',
    priceIdAnnual: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_ANNUAL ?? '',
    highlighted: false,
  },
] as const;

export const FAQ = [
  {
    q: 'Is a credit card required for the free trial?',
    a: 'Yes — a card is required to start the 14-day trial, but you won\'t be charged until the trial ends. You can cancel anytime before that and you\'ll never pay a thing.',
  },
  {
    q: 'What languages are supported?',
    a: 'English, Thai, Indonesian, Malay, Vietnamese, and Arabic (with RTL support). Growth and Pro plans unlock all 6 languages.',
  },
  {
    q: 'Can customers order directly from the menu?',
    a: 'Yes, on Growth and Pro plans. Customers browse the menu, add items to a cart, and place an order. You get a real-time cashier dashboard and kitchen display.',
  },
  {
    q: 'Does the ordering system handle payments?',
    a: 'No — and that\'s intentional. Qorobi handles order capture and kitchen routing; payment is collected by your staff using your existing cash, card terminal, or any method you already use. Customers see a full itemised breakdown with totals before placing their order.',
  },
  {
    q: 'What happens when my trial ends?',
    a: "You'll receive an email reminder before your trial ends. If you choose not to continue, your account is canceled and your public menu is taken offline — your data stays safe in case you return.",
  },
  {
    q: 'Is there a limit on menu items?',
    a: 'The Starter plan supports up to 75 items — plenty for most single-location menus. Upgrade to Growth or Pro for unlimited items across all your branches.',
  },
  {
    q: 'Do you support multiple locations?',
    a: 'Yes. Starter supports 1 branch, Growth supports 3, and Pro supports 10. Each branch has its own QR code, menu, and analytics.',
  },
  {
    q: 'How do I print the QR code?',
    a: 'Download your QR as a high-resolution PNG or SVG from the dashboard and print it yourself, or use our print-ready card template.',
  },
  {
    q: 'How do I cancel my subscription?',
    a: 'Cancel anytime from the Billing page in your dashboard. Your plan stays active until the end of the billing period — no partial refunds, no surprises.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'Visa, Mastercard, Amex, PayPal, Apple Pay, and Google Pay. Billing is handled by Paddle as Merchant of Record.',
  },
];
