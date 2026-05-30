'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SITE } from '@/lib/constants';
import { fadeInUp, staggerContainer } from '@/lib/animation';

const paymentMethods = [
  { name: 'Visa', icon: 'VISA' },
  { name: 'Mastercard', icon: 'MC' },
  { name: 'Amex', icon: 'AMEX' },
  { name: 'Apple Pay', icon: 'Apple Pay' },
  { name: 'Google Pay', icon: 'Google Pay' },
  { name: 'PayPal', icon: 'PayPal' },
];

export default function CTASection() {
  return (
    <section id="cta" className="relative py-24 md:py-32 overflow-hidden bg-[#1F2937]">
      {/* Warm glow background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(217,119,6,0.08),transparent_70%)]" />
      <div className="absolute inset-0 bg-grid opacity-[0.03]" />

      <motion.div
        className="relative z-10 mx-auto max-w-6xl px-6 flex flex-col items-center text-center"
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <motion.h2
          variants={fadeInUp}
          className="text-3xl font-bold text-white md:text-5xl"
        >
          Start your free 14-day trial
        </motion.h2>

        <motion.p
          variants={fadeInUp}
          className="mt-4 text-[#9CA3AF] max-w-md"
        >
          No commitment. Set up in under 5 minutes.
        </motion.p>

        <motion.div variants={fadeInUp} className="mt-8">
          <a href={`${SITE.appUrl}/sign-up?plan=growth`}>
            <Button
              size="lg"
              className="h-14 rounded-xl bg-[#D97706] px-8 text-base font-medium text-white shadow-2xl shadow-amber-600/30 hover:bg-[#C68A2B] hover:shadow-amber-600/40 transition-all duration-200"
            >
              Get started free
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </a>
        </motion.div>

        <motion.p
          variants={fadeInUp}
          className="mt-4 text-xs text-[#6B7280]"
        >
          14-day free trial &middot; Cancel anytime
        </motion.p>

        {/* Payment methods */}
        <motion.div
          variants={fadeInUp}
          className="mt-10 flex flex-wrap justify-center items-center gap-2"
        >
          {paymentMethods.map((pm) => (
            <span
              key={pm.name}
              className="whitespace-nowrap rounded-md border border-[#374151] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-[#6B7280]"
              title={pm.name}
            >
              {pm.icon}
            </span>
          ))}
        </motion.div>
        <motion.p
          variants={fadeInUp}
          className="mt-2 text-[11px] text-[#6B7280]"
        >
          Secure payments powered by Paddle
        </motion.p>
      </motion.div>
    </section>
  );
}
