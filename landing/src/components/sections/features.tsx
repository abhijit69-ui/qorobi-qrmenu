'use client';

import { motion } from 'framer-motion';
import { Languages, ShoppingCart, BarChart3, QrCode, Building2, Zap } from 'lucide-react';
import { fadeInUp, staggerContainer } from '@/lib/animation';

const features = [
  {
    icon: Languages,
    title: 'Multilingual menus',
    description: '6 languages with automatic detection and RTL support for Arabic. Customers read in their own language.',
    size: 'large',
  },
  {
    icon: ShoppingCart,
    title: 'Real-time ordering',
    description: 'Cart → order → kitchen display → cashier dashboard — all synced in real-time via SSE.',
    size: 'large',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description: 'Scans, unique visitors, top items, peak hours — know what works.',
    size: 'small',
  },
  {
    icon: QrCode,
    title: 'QR generation',
    description: 'High-resolution PNG & SVG, print-ready, with permanent slug locks.',
    size: 'small',
  },
  {
    icon: Building2,
    title: 'Multiple branches',
    description: 'Manage all your locations from one dashboard with per-branch analytics.',
    size: 'small',
  },
  {
    icon: Zap,
    title: 'Instant updates',
    description: 'Change a price or mark item sold out — live in seconds, no reprinting.',
    size: 'small',
  },
];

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
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Everything a modern restaurant needs
          </h2>
          <p className="mt-4 text-zinc-400 max-w-lg mx-auto">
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
          {/* Large card 1 — Multilingual */}
          <motion.div
            variants={fadeInUp}
            className="group relative col-span-4 overflow-hidden rounded-2xl border border-white/5 bg-[#111] p-8 transition-all duration-300 hover:border-purple-500/20 hover:shadow-lg hover:shadow-purple-600/5 md:col-span-2"
          >
            {/* Mini mockup */}
            <div className="absolute top-4 right-4 flex gap-1">
              {['EN', 'TH', 'ID', 'AR'].map((lang) => (
                <span
                  key={lang}
                  className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-400"
                >
                  {lang}
                </span>
              ))}
            </div>
            <Languages className="mb-4 h-6 w-6 text-purple-400" />
            <h3 className="text-lg font-semibold text-white mb-2">{features[0].title}</h3>
            <p className="text-sm text-zinc-400 max-w-sm">{features[0].description}</p>
          </motion.div>

          {/* Large card 2 — Ordering */}
          <motion.div
            variants={fadeInUp}
            className="group relative col-span-4 overflow-hidden rounded-2xl border border-white/5 bg-[#111] p-8 transition-all duration-300 hover:border-purple-500/20 hover:shadow-lg hover:shadow-purple-600/5 md:col-span-2"
          >
            <ShoppingCart className="mb-4 h-6 w-6 text-purple-400" />
            <h3 className="text-lg font-semibold text-white mb-2">{features[1].title}</h3>
            <p className="text-sm text-zinc-400 max-w-sm">{features[1].description}</p>
          </motion.div>

          {/* Small cards */}
          {features.slice(2).map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                variants={fadeInUp}
                className="group col-span-4 rounded-2xl border border-white/5 bg-[#111] p-6 transition-all duration-300 hover:border-purple-500/20 hover:shadow-lg hover:shadow-purple-600/5 sm:col-span-2 md:col-span-1"
              >
                <Icon className="mb-3 h-5 w-5 text-purple-400" />
                <h3 className="text-sm font-semibold text-white mb-1.5">{feature.title}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{feature.description}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
