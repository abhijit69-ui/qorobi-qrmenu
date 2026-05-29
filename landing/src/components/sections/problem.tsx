'use client';

import { motion } from 'framer-motion';
import { X, Check } from 'lucide-react';
import { fadeInLeft, fadeInRight, staggerContainer } from '@/lib/animation';

const painPoints = [
  'Reprinting menus costs money every time prices change',
  'Language barriers lose customers who can\'t read the menu',
  'No idea which items are actually popular',
  'Manual order-taking is slow and error-prone',
  'Customers wait for printed menus that may be outdated',
];

const benefits = [
  'Update menu instantly from your phone — zero printing costs',
  '6 languages, customers read in their own language automatically',
  'Real-time analytics on every scan, view, and order',
  'Optional ordering system built-in — no extra hardware',
  'Customers scan and browse immediately — no waiting',
];

export default function ProblemSection() {
  return (
    <section id="problem" className="py-24 md:py-32 bg-[#FAF7F2]">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="grid gap-8 md:grid-cols-2"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {/* Before */}
          <motion.div
            variants={fadeInLeft}
            className="rounded-2xl border border-red-200 bg-red-50/50 p-8"
          >
            <h3 className="text-lg font-semibold text-red-700 mb-6">
              Before Qorobi
            </h3>
            <ul className="space-y-4">
              {painPoints.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100">
                    <X className="h-3 w-3 text-red-500" />
                  </span>
                  <span className="text-sm text-[#4B5563]">{point}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* After */}
          <motion.div
            variants={fadeInRight}
            className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-8"
          >
            <h3 className="text-lg font-semibold text-emerald-700 mb-6">
              With Qorobi
            </h3>
            <ul className="space-y-4">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                    <Check className="h-3 w-3 text-emerald-500" />
                  </span>
                  <span className="text-sm text-[#1F2937]">{benefit}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
