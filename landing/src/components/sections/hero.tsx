'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SITE } from '@/lib/constants';
import { fadeInUp, fadeInUpSlow, staggerContainer } from '@/lib/animation';

export default function HeroSection() {
  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16"
    >
      {/* Background grid */}
      <div className="absolute inset-0 bg-grid opacity-40" />

      {/* Purple radial glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.15),transparent_70%)] pointer-events-none" />

      {/* Bottom glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-64 bg-gradient-to-t from-violet-600/5 to-transparent pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: Text */}
          <motion.div
            className="flex flex-col items-center text-center lg:items-start lg:text-left"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {/* Eyebrow badge */}
            <motion.div
              variants={fadeInUp}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-4 py-1.5 text-xs font-medium text-purple-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
              No app required &middot; No reprinting &middot; No language barriers
            </motion.div>

            {/* Headline */}
            <motion.h1
              variants={fadeInUp}
              className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
            >
              <span className="text-white">The QR menu your</span>{' '}
              <span className="animate-shimmer text-gradient-strong">customers</span>{' '}
              <span className="text-white">actually use</span>
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              variants={fadeInUpSlow}
              className="mt-6 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg"
            >
              Multilingual QR menus, real-time ordering, and kitchen management — all on your phone. No app. No reprinting. Built for restaurants in Southeast Asia.
            </motion.p>

            {/* CTAs */}
            <motion.div
              variants={fadeInUp}
              className="mt-8 flex flex-col sm:flex-row items-center gap-4"
            >
              <a href={`${SITE.appUrl}/sign-up?plan=growth`}>
                <Button
                  size="lg"
                  className="h-12 rounded-xl bg-purple-600 px-6 text-sm font-medium text-white shadow-xl shadow-purple-600/30 hover:bg-purple-500 hover:shadow-purple-600/40 transition-all duration-200"
                >
                  Start Free Trial &mdash; it&apos;s free
                </Button>
              </a>
              <a
                href="/#demo"
                className="group inline-flex items-center gap-2 text-sm font-medium text-zinc-300 transition-colors hover:text-white"
              >
                See live demo
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </motion.div>

            {/* Trust text */}
            <motion.p
              variants={fadeInUp}
              className="mt-6 text-xs text-zinc-500"
            >
              14-day free trial &middot; No credit card required &middot; Cancel anytime
            </motion.p>
          </motion.div>

          {/* Right: Phone Mockup */}
          <motion.div
            className="relative flex items-center justify-center"
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
          >
            <div className="relative">
              {/* Phone frame */}
              <div className="relative h-[520px] w-[260px] rounded-[36px] border-2 border-zinc-700 bg-black p-3 shadow-2xl shadow-purple-600/10">
                {/* Notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-6 w-32 rounded-b-xl bg-black z-10" />
                {/* Screen */}
                <div className="h-full w-full rounded-[24px] bg-zinc-900 overflow-hidden">
                  {/* Status bar */}
                  <div className="flex items-center justify-between px-4 pt-8 pb-2">
                    <span className="text-[10px] text-zinc-400">9:41</span>
                    <div className="flex items-center gap-1">
                      <div className="h-1.5 w-3 rounded-full bg-zinc-400" />
                      <div className="h-1.5 w-3 rounded-full bg-zinc-400" />
                    </div>
                  </div>
                  {/* Menu preview content */}
                  <div className="px-4">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="h-5 w-5 rounded-full bg-purple-600 flex items-center justify-center">
                        <span className="text-[8px] font-bold text-white">Q</span>
                      </div>
                      <span className="text-[10px] font-semibold text-white">Bangkok Kitchen</span>
                    </div>
                    <div className="flex gap-1.5 mb-3 overflow-x-auto">
                      {['Popular', 'Thai', 'Dessert'].map((cat) => (
                        <span
                          key={cat}
                          className="shrink-0 rounded-full bg-zinc-800 px-2.5 py-1 text-[9px] text-zinc-300"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex gap-2.5">
                          <div className="h-10 w-10 shrink-0 rounded-lg bg-zinc-800" />
                          <div className="flex-1 space-y-1">
                            <div className="h-2.5 w-20 rounded bg-zinc-800" />
                            <div className="h-2 w-32 rounded bg-zinc-800/60" />
                            <div className="h-2.5 w-8 rounded bg-purple-600/40" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Glow behind phone */}
              <div className="absolute -inset-8 bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.08),transparent_70%)]" />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
      >
        <motion.div
          className="h-8 w-5 rounded-full border border-zinc-600 flex items-start justify-center p-1"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.div
            className="h-2 w-1 rounded-full bg-zinc-400"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>
    </section>
  );
}
