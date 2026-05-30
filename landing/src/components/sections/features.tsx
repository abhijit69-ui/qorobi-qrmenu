'use client';

import { motion } from 'framer-motion';
import { Languages, ShoppingCart, BarChart3, QrCode, Building2, Zap } from 'lucide-react';
import { fadeInUp, staggerContainer } from '@/lib/animation';

const features = [
  {
    icon: Languages,
    title: 'Multilingual menus',
    description: 'Add your menu in up to 6 SEA languages. Customers switch with one tap — including RTL support for Arabic.',
  },
  {
    icon: ShoppingCart,
    title: 'Real-time ordering',
    description: 'Cart → order → kitchen display → cashier dashboard — all synced in real-time via SSE.',
  },
  {
    icon: QrCode,
    title: 'QR generation',
    description: 'High-resolution PNG & SVG, print-ready, with permanent slug locks.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description: 'Scans, unique visitors, top items, peak hours — know what works.',
  },
  {
    icon: Building2,
    title: 'Multiple branches',
    description: 'Manage all your locations from one dashboard with per-branch analytics.',
  },
  {
    icon: Zap,
    title: 'Instant updates',
    description: 'Change a price or mark item sold out — live in seconds, no reprinting.',
  },
];

function FeatureCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={fadeInUp}
      className={`group rounded-2xl border border-[#E8DFD1] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-600/8 hover:border-amber-200/50 ${className}`}
    >
      {children}
    </motion.div>
  );
}

export default function FeaturesSection() {
  return (
    <section id="features" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="text-center mb-16"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold text-[#1F2937] md:text-4xl">
            Everything a modern restaurant needs
          </h2>
          <p className="mt-4 text-[#6B7280] max-w-lg mx-auto">
            From QR menus to real-time ordering — one platform, one dashboard.
          </p>
        </motion.div>

        <motion.div
          className="grid gap-4 md:grid-cols-4"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {/* ── Hero card: Multilingual menus (col-span-3) ── */}
          <FeatureCard className="col-span-4 md:col-span-3 p-8 relative overflow-hidden">
            {/* Language badges */}
            <div className="flex flex-wrap gap-1.5 mb-6">
              {['English', 'Thai', 'Indonesian', 'Arabic', 'Vietnamese', 'Malay'].map((lang) => (
                <span
                  key={lang}
                  className="rounded-md bg-[#F5EFE6] px-2.5 py-1 text-[11px] font-medium text-[#6B7280] transition-colors group-hover:bg-amber-50 group-hover:text-amber-700"
                >
                  {lang}
                </span>
              ))}
            </div>
            <Languages className="mb-4 h-7 w-7 text-[#D97706]" />
            <h3 className="text-xl font-semibold text-[#1F2937] mb-2">{features[0].title}</h3>
            <p className="text-sm text-[#6B7280] max-w-md leading-relaxed">{features[0].description}</p>
            {/* Subtle decorative gradient */}
            <div className="absolute -bottom-8 -right-8 h-32 w-32 rounded-full bg-gradient-to-br from-amber-600/5 to-transparent pointer-events-none" />
          </FeatureCard>

          {/* ── Small card: QR Generation (col-span-1) ── */}
          <FeatureCard className="col-span-4 md:col-span-1 p-6">
            <QrCode className="mb-3 h-5 w-5 text-[#D97706]" />
            <h3 className="text-base font-semibold text-[#1F2937] mb-1.5">{features[2].title}</h3>
            <p className="text-sm text-[#6B7280] leading-relaxed">{features[2].description}</p>
          </FeatureCard>

          {/* ── Medium card: Real-time ordering (col-span-2) ── */}
          <FeatureCard className="col-span-4 md:col-span-2 p-8">
            <ShoppingCart className="mb-4 h-6 w-6 text-[#D97706]" />
            <h3 className="text-lg font-semibold text-[#1F2937] mb-2">{features[1].title}</h3>
            <p className="text-sm text-[#6B7280] max-w-sm leading-relaxed">{features[1].description}</p>
          </FeatureCard>

          {/* ── Small card: Analytics (col-span-1) ── */}
          <FeatureCard className="col-span-4 md:col-span-1 p-6">
            <BarChart3 className="mb-3 h-5 w-5 text-[#D97706]" />
            <h3 className="text-base font-semibold text-[#1F2937] mb-1.5">{features[3].title}</h3>
            <p className="text-sm text-[#6B7280] leading-relaxed">{features[3].description}</p>
          </FeatureCard>

          {/* ── Small card: Multiple branches (col-span-1) ── */}
          <FeatureCard className="col-span-4 md:col-span-1 p-6">
            <Building2 className="mb-3 h-5 w-5 text-[#D97706]" />
            <h3 className="text-base font-semibold text-[#1F2937] mb-1.5">{features[4].title}</h3>
            <p className="text-sm text-[#6B7280] leading-relaxed">{features[4].description}</p>
          </FeatureCard>

          {/* ── Banner card: Instant updates (col-span-4) ── */}
          <FeatureCard className="col-span-4 p-6 flex items-center gap-5">
            <div className="rounded-xl bg-amber-50 p-3 group-hover:bg-amber-100 transition-colors">
              <Zap className="h-6 w-6 text-[#D97706]" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1F2937]">{features[5].title}</h3>
              <p className="text-sm text-[#6B7280] mt-0.5">{features[5].description}</p>
            </div>
          </FeatureCard>
        </motion.div>
      </div>
    </section>
  );
}
