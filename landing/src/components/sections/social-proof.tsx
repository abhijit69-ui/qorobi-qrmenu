'use client';

import { motion } from 'framer-motion';
import { fadeInUp } from '@/lib/animation';

const countries = [
  { flag: '🇹🇭', name: 'Thailand' },
  { flag: '🇮🇩', name: 'Indonesia' },
  { flag: '🇲🇾', name: 'Malaysia' },
  { flag: '🇻🇳', name: 'Vietnam' },
  { flag: '🇦🇪', name: 'UAE' },
];

export default function SocialProofSection() {
  return (
    <section id="social-proof" className="border-y border-white/5 bg-white/[0.02]">
      <motion.div
        className="mx-auto max-w-6xl px-6 py-6"
        variants={fadeInUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <p className="text-center text-sm text-zinc-500">
          Trusted by restaurants across{' '}
          {countries.map((c, i) => (
            <span key={c.name}>
              <span className="inline-flex items-center gap-1">
                <span>{c.flag}</span>
                <span className="text-zinc-400">{c.name}</span>
              </span>
              {i < countries.length - 2 && <span className="text-zinc-600"> · </span>}
              {i === countries.length - 2 && <span className="text-zinc-600"> and </span>}
            </span>
          ))}
        </p>
      </motion.div>
    </section>
  );
}
