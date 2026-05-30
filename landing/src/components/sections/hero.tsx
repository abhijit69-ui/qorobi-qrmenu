'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SITE } from '@/lib/constants';
import { fadeInUp, fadeInUpSlow, staggerContainer } from '@/lib/animation';
import Image from 'next/image';
import Link from 'next/link';

export default function HeroSection() {
  return (
    <section
      id='hero'
      className='relative min-h-screen flex items-center justify-center overflow-hidden pt-16'
    >
      {/* Warm ambient glow */}
      <div className='absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[radial-gradient(ellipse_at_center,rgba(217,119,6,0.08),transparent_70%)] pointer-events-none' />

      {/* Bottom warm glow */}
      <div className='absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-64 bg-linear-to-t from-amber-600/5 to-transparent pointer-events-none' />

      {/* Subtle background pattern */}
      <div className='absolute inset-0 bg-grid opacity-20' />

      <div className='relative z-10 mx-auto max-w-6xl px-6'>
        <div className='grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16'>
          {/* Left: Text */}
          <motion.div
            className='flex flex-col items-center text-center lg:items-start lg:text-left'
            variants={staggerContainer}
            initial='hidden'
            animate='visible'
          >
            {/* Eyebrow badge */}
            <motion.div
              variants={fadeInUp}
              className='mb-6 inline-flex items-center gap-2 rounded-full border border-amber-600/20 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-700'
            >
              <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
              QR Menus
              <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
              6 Languages
              <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
              Live Ordering
            </motion.div>

            {/* Headline */}
            <motion.h1
              variants={fadeInUp}
              className='text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl text-[#1F2937]'
            >
              The QR menu your{' '}
              <span className='animate-shimmer text-gradient'>customers</span>{' '}
              actually use
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              variants={fadeInUpSlow}
              className='mt-6 max-w-lg text-base leading-relaxed text-[#6B7280] sm:text-lg'
            >
              Multilingual QR menus, real-time ordering, and kitchen management
              — all on your phone. No app. No reprinting. Built for restaurants
              in Southeast Asia.
            </motion.p>

            {/* CTAs */}
            <motion.div
              variants={fadeInUp}
              className='mt-8 flex flex-col sm:flex-row items-center gap-4'
            >
              <a href={`${SITE.appUrl}/sign-up?plan=growth`}>
                <Button
                  size='lg'
                  className='h-12 rounded-xl bg-[#D97706] px-6 text-sm font-medium text-white shadow-xl shadow-amber-600/30 hover:bg-[#C68A2B] hover:shadow-amber-600/40 transition-all duration-200'
                >
                  Start Free Trial &mdash; it&apos;s free
                </Button>
              </a>
              <Link
                href='/#demo'
                className='group inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#1F2937]'
              >
                See live demo
                <ArrowRight className='h-4 w-4 transition-transform group-hover:translate-x-0.5' />
              </Link>
            </motion.div>

            {/* Trust text */}
            <motion.p
              variants={fadeInUp}
              className='mt-6 text-xs text-[#9CA3AF]'
            >
              14-day free trial &middot; Cancel anytime
            </motion.p>
          </motion.div>

          {/* Right: Hero Image */}
          <motion.div
            className='relative flex items-center justify-center'
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
          >
            <div className='animate-bob'>
              <Image
                src='/assets/qorobi-hero.png'
                alt='Restaurant using Qorobi QR menu'
                width={600}
                height={600}
                className='w-full h-auto'
                priority
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        className='absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
      >
        <motion.div
          className='h-8 w-5 rounded-full border border-[#D1D5DB] flex items-start justify-center p-1'
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.div
            className='h-2 w-1 rounded-full bg-[#9CA3AF]'
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>
      {/* <Image
        src='/assets/qorobi-hero.png'
        alt='Restaurant using Qorobi QR menu'
        width={600}
        height={450}
        className='w-full h-auto object-cover'
        priority
      /> */}
    </section>
  );
}
