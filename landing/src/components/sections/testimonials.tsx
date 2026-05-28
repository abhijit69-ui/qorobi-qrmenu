'use client';

import { motion } from 'framer-motion';
import { Quote } from 'lucide-react';
import { fadeInUp, staggerContainer } from '@/lib/animation';

const testimonials = [
  {
    quote: 'We switched from printed menus to Qorobi and it changed everything. Updating prices used to cost us thousands in reprinting every year. Now I do it from my phone in seconds.',
    name: 'Somchai W.',
    role: 'Owner, Bangkok Kitchen',
    country: '🇹🇭',
  },
  {
    quote: 'Having the menu in 6 languages was a game-changer for our tourist customers. We saw a noticeable increase in orders from Arabic-speaking guests after switching.',
    name: 'Maria L.',
    role: 'Manager, Bali Cafe',
    country: '🇮🇩',
  },
  {
    quote: 'The ordering system is brilliant. Customers love it, our kitchen staff loves it, and I love that I can see real-time analytics from anywhere. Worth every penny.',
    name: 'Alex T.',
    role: 'Director, KL Food Group',
    country: '🇲🇾',
  },
];

export default function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="text-center mb-16"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Loved by restaurant owners
          </h2>
          <p className="mt-4 text-zinc-400">
            Real stories from real operators in Southeast Asia.
          </p>
        </motion.div>

        <motion.div
          className="grid gap-6 md:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {testimonials.map((t) => (
            <motion.div
              key={t.name}
              variants={fadeInUp}
              className="group relative rounded-2xl border border-white/10 bg-white/5 p-6 transition-all duration-300 hover:border-purple-500/20 hover:shadow-lg hover:shadow-purple-600/5"
            >
              <Quote className="mb-4 h-6 w-6 text-purple-500/40" />
              <blockquote className="text-sm text-zinc-300 leading-relaxed mb-6">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-zinc-300">
                  {t.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{t.name}</p>
                  <p className="text-xs text-zinc-500">
                    {t.role} {t.country}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
