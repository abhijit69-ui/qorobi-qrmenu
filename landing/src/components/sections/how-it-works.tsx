'use client';

import { motion } from 'framer-motion';
import { PenLine, Printer, QrCode } from 'lucide-react';
import { fadeInUp, staggerContainer } from '@/lib/animation';

const steps = [
  {
    number: '01',
    icon: PenLine,
    title: 'Create your menu',
    description: 'Add items, set prices, upload photos. Changes reflect instantly — no reprinting.',
  },
  {
    number: '02',
    icon: Printer,
    title: 'Print your QR code',
    description: 'Download high-resolution PNG or SVG. Print and place on tables in minutes.',
  },
  {
    number: '03',
    icon: QrCode,
    title: 'Customers scan & order',
    description: 'Instant menu in their language. Optional ordering system with real-time updates.',
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="text-center mb-16"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            How it works
          </h2>
          <p className="mt-4 text-zinc-400 max-w-md mx-auto">
            Get your menu online in under 10 minutes. Three simple steps.
          </p>
        </motion.div>

        <motion.div
          className="relative grid gap-8 md:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {/* Connecting line (desktop) */}
          <div className="absolute top-12 left-[15%] right-[15%] h-px bg-gradient-to-r from-purple-600/40 via-purple-500/60 to-purple-600/40 hidden md:block" />

          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                variants={fadeInUp}
                className="relative flex flex-col items-center text-center"
              >
                {/* Number + Icon */}
                <div className="relative z-10 mb-6 flex h-24 w-24 items-center justify-center rounded-2xl border border-white/5 bg-[#111]">
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-600/10 to-purple-600/5" />
                  <Icon className="h-8 w-8 text-purple-400" />
                </div>
                {/* Step number */}
                <span className="text-xs font-semibold tracking-widest text-purple-500 mb-2">
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-zinc-400 max-w-xs">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
