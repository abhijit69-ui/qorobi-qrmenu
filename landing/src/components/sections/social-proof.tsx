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
    <section id="social-proof" className="border-y border-[#E8DFD1] bg-[#FCFAF7]">
      <motion.div
        className="mx-auto max-w-6xl px-6 py-6"
        variants={fadeInUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <p className="text-center text-sm text-[#9CA3AF]">
          Trusted by restaurants across{' '}
          {countries.map((c, i) => (
            <span key={c.name}>
              <span className="inline-flex items-center gap-1">
                <span>{c.flag}</span>
                <span className="text-[#6B7280]">{c.name}</span>
              </span>
              {i < countries.length - 2 && <span className="text-[#D1D5DB]"> · </span>}
              {i === countries.length - 2 && <span className="text-[#D1D5DB]"> and </span>}
            </span>
          ))}
        </p>
      </motion.div>
    </section>
  );
}
