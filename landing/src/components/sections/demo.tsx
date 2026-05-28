'use client';

import { motion } from 'framer-motion';
import { ExternalLink, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { fadeInUp } from '@/lib/animation';

export default function DemoSection() {
  return (
    <section id="demo" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          className="flex flex-col items-center text-center"
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            See it in action
          </h2>
          <p className="mt-4 text-zinc-400 max-w-lg">
            Scan the QR or tap the link to browse a real live menu — with ordering, 
            multilingual support, and real-time updates.
          </p>

          {/* QR Code placeholder */}
          <div className="mt-10 mb-6 flex items-center justify-center">
            <div className="relative h-40 w-40 rounded-2xl border border-white/10 bg-white p-3 shadow-xl shadow-purple-600/5">
              {/* Placeholder QR pattern */}
              <div className="h-full w-full rounded-lg bg-zinc-100 flex items-center justify-center">
                <QrCode className="h-12 w-12 text-zinc-800" />
              </div>
              {/* Breathing glow */}
              <div className="absolute inset-0 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.06),transparent_70%)]" />
            </div>
          </div>

          <p className="text-xs text-zinc-500 mb-6">
            Scan to see a live demo menu
          </p>

          <a
            href="/m/demo-restaurant"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              variant="outline"
              className="h-11 rounded-xl border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              Open demo menu
              <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
