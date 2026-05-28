'use client';

import { motion } from 'framer-motion';
import { FAQ } from '@/lib/constants';
import { fadeInUp, staggerContainer } from '@/lib/animation';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

function AccordionItem({
  question,
  answer,
  isOpen,
  onToggle,
}: {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-white/5">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between py-4 text-left transition-colors hover:text-white"
        aria-expanded={isOpen}
      >
        <span className="text-sm font-medium text-zinc-300">{question}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <motion.div
        initial={false}
        animate={{
          height: isOpen ? 'auto' : 0,
          opacity: isOpen ? 1 : 0,
        }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <p className="pb-4 text-sm text-zinc-500 leading-relaxed">{answer}</p>
      </motion.div>
    </div>
  );
}

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const mid = Math.ceil(FAQ.length / 2);
  const leftCol = FAQ.slice(0, mid);
  const rightCol = FAQ.slice(mid);

  const handleToggle = (index: number) => {
    // For the right column, offset index by mid
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-24 md:py-32">
      {/* JSON-LD for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
              },
            })),
          }),
        }}
      />

      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="text-center mb-16"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-zinc-400">
            Everything you need to know about Qorobi.
          </p>
        </motion.div>

        <motion.div
          className="grid gap-x-12 md:grid-cols-2"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {/* Left column */}
          <motion.div variants={fadeInUp}>
            {leftCol.map((item, i) => (
              <AccordionItem
                key={item.q}
                question={item.q}
                answer={item.a}
                isOpen={openIndex === i}
                onToggle={() => handleToggle(i)}
              />
            ))}
          </motion.div>

          {/* Right column */}
          <motion.div variants={fadeInUp}>
            {rightCol.map((item, i) => (
              <AccordionItem
                key={item.q}
                question={item.q}
                answer={item.a}
                isOpen={openIndex === mid + i}
                onToggle={() => handleToggle(mid + i)}
              />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
