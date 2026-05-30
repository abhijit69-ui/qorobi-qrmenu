'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { Languages, QrCode, Zap, BarChart3, Building2 } from 'lucide-react';
import { fadeInUp, fadeInLeft, fadeInRight } from '@/lib/animation';

const features = [
  {
    id: 'multilingual',
    icon: Languages,
    title: 'Multilingual Menus',
    description:
      'Add your menu in up to 6 SEA languages — English, Thai, Indonesian, Malay, Vietnamese, and Arabic (with RTL support). Customers switch languages with one tap.',
    image: '/assets/multi.png',
  },
  {
    id: 'qr',
    icon: QrCode,
    title: 'QR Generation',
    description:
      'High-resolution PNG & SVG, print-ready, with permanent slug locks. Generate unique QR codes for every branch.',
    image: '/assets/qr.png',
  },
  {
    id: 'realtime',
    icon: Zap,
    title: 'Real-time Updates',
    description:
      'Change a price or mark item sold out — live in seconds across all menus. No reprinting, no delays.',
    image: '/assets/realtime.png',
  },
  {
    id: 'analytics',
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description:
      "Scans, unique visitors, top items, peak hours. Know exactly what works and what doesn't.",
    image: '/assets/anal2.png',
  },
  {
    id: 'branches',
    icon: Building2,
    title: 'Multi-Branch Management',
    description:
      'Manage all your locations from one dashboard with per-branch menus, analytics, and QR codes.',
    image: '/assets/bra.png',
  },
];

export default function HowItWorksSection() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [isAutoRotating, setIsAutoRotating] = useState(true);

  const handleSelect = useCallback((index: number) => {
    setActiveFeature(index);
    setIsAutoRotating(false);
    // Resume auto-rotate after 10 seconds of inactivity
    setTimeout(() => setIsAutoRotating(true), 10000);
  }, []);

  // Auto-rotate every 5 seconds
  useEffect(() => {
    if (!isAutoRotating) return;
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isAutoRotating]);

  const feature = features[activeFeature];
  const Icon = feature.icon;

  return (
    <section id='how-it-works' className='py-24 md:py-32'>
      <div className='mx-auto max-w-6xl px-6'>
        <motion.div
          className='text-center mb-16'
          variants={fadeInUp}
          initial='hidden'
          whileInView='visible'
          viewport={{ once: true }}
        >
          <h2 className='text-3xl font-bold text-[#1F2937] md:text-4xl'>
            Everything you need to run your restaurant
          </h2>
          <p className='mt-4 text-[#6B7280] max-w-md mx-auto'>
            Click a feature to see it in action. Or sit back and watch the
            showcase.
          </p>
        </motion.div>

        <div className='flex flex-col-reverse gap-10 lg:grid lg:grid-cols-2 lg:gap-16 items-center'>
          {/* Left: Feature List */}
          <motion.div
            className='space-y-3'
            variants={fadeInLeft}
            initial='hidden'
            whileInView='visible'
            viewport={{ once: true }}
          >
            {features.map((f, i) => {
              const IconComponent = f.icon;
              const isActive = i === activeFeature;
              return (
                <button
                  key={f.id}
                  onClick={() => handleSelect(i)}
                  className={`w-full text-left rounded-xl p-4 transition-all duration-300 ${
                    isActive
                      ? 'bg-[#F5EFE6] shadow-lg lg:shadow-sm ring-2 lg:ring-1 ring-[#D97706] lg:ring-[#E8DFD1]'
                      : 'hover:bg-[#FAF7F2] hover:ring-1 hover:ring-[#E8DFD1]/50'
                  }`}
                >
                  <div className='flex items-start gap-4'>
                    <div
                      className={`shrink-0 flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-300 ${
                        isActive
                          ? 'bg-[#D97706] text-white'
                          : 'bg-[#F5EFE6] text-[#6B7280]'
                      }`}
                    >
                      <IconComponent className='h-5 w-5' />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <h3
                        className={`text-base font-semibold transition-colors duration-300 ${
                          isActive ? 'text-[#1F2937]' : 'text-[#4B5563]'
                        }`}
                      >
                        {f.title}
                      </h3>
                      <p
                        className={`text-sm mt-1 leading-relaxed transition-colors duration-300 line-clamp-2 lg:line-clamp-none ${
                          isActive ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {f.description}
                      </p>
                    </div>
                    {/* Active indicator dot */}
                    <div
                      className={`shrink-0 mt-2 h-2 w-2 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'bg-[#D97706] scale-100'
                          : 'bg-transparent scale-0'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </motion.div>

          {/* Right: Screenshot */}
          <motion.div
            className='relative flex items-center justify-center'
            variants={fadeInRight}
            initial='hidden'
            whileInView='visible'
            viewport={{ once: true }}
          >
            <div className='relative w-full max-w-[500px]'>
              <AnimatePresence mode='wait'>
                <motion.div
                  key={feature.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className='rounded-2xl overflow-hidden shadow-xl shadow-amber-600/5 ring-1 ring-[#E8DFD1]'
                >
                  <Image
                    src={feature.image}
                    alt={`${feature.title} screenshot`}
                    width={500}
                    height={375}
                    className='w-full h-auto object-cover'
                  />
                  {/* Overlay label */}
                  <div className='absolute top-3 left-3 rounded-lg bg-white/90 backdrop-blur-sm px-3 py-1.5 shadow-sm ring-1 ring-[#E8DFD1]'>
                    <div className='flex items-center gap-2'>
                      <Icon className='h-3.5 w-3.5 text-[#D97706]' />
                      <span className='text-xs font-medium text-[#1F2937]'>
                        {feature.title}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Auto-rotate indicator dots */}
              <div className='flex justify-center mt-6 gap-2'>
                {features.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === activeFeature
                        ? 'w-6 bg-[#D97706]'
                        : 'w-1.5 bg-[#E8DFD1] hover:bg-[#D1D5DB]'
                    }`}
                    aria-label={`Show ${features[i].title}`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
