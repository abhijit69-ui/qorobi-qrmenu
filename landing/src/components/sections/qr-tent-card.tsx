'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import QRCode from 'qrcode';
import { SITE } from '@/lib/constants';

export default function QrTentCard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      void QRCode.toCanvas(canvasRef.current, `${SITE.appUrl}/m/demo`, {
        width: 150,
        margin: 2,
        color: { dark: '#ffffff', light: '#18181b' },
      });
    }
  }, []);

  return (
    <motion.div
      className="relative"
      style={{ perspective: '800px' }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.7, ease: 'easeOut' }}
    >
      {/* Cast shadow on the table */}
      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[160px] h-3 bg-black/40 blur-xl rounded-full" />

      {/* The card itself — angled with realistic perspective */}
      <div
        className="relative w-[190px] origin-bottom cursor-default"
        style={{ transform: 'rotateX(10deg) rotateY(-4deg)' }}
      >
        {/* Fold/crease at the top of the tent card */}
        <div className="absolute -top-[1px] left-[5%] right-[5%] h-[2px] rounded-full bg-gradient-to-r from-transparent via-zinc-300/80 to-transparent" />

        {/* Card body — dark themed to match the hero */}
        <div className="rounded-xl bg-zinc-900 p-4 shadow-2xl shadow-black/50 ring-1 ring-zinc-800/50">
          {/* QR Code with its own light background for contrast */}
          <div className="flex justify-center mb-3">
            <div className="rounded-lg bg-white p-2 shadow-inner shadow-black/10">
              <canvas ref={canvasRef} width={150} height={150} className="block w-[150px] h-[150px]" />
            </div>
          </div>

          {/* Decorative divider */}
          <div className="relative mb-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-dashed border-zinc-800" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-zinc-900 px-2">
                <svg className="h-3 w-3 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </span>
            </div>
          </div>

          {/* Main call to action */}
          <p className="text-center text-[11px] font-semibold text-zinc-100 leading-snug">
            Scan to view our menu &amp; order
          </p>

          {/* Powered by */}
          <div className="flex items-center justify-center gap-1 mt-2.5">
            <span className="text-[7px] uppercase tracking-wider text-zinc-500">Powered by</span>
            <span className="text-[8px] font-bold text-purple-400">Qorobi</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
