'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { fadeInUp } from '@/lib/animation';
import Image from 'next/image';

export default function DemoSection() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;

    // Max tilt of 15 degrees
    const tiltX = -(mouseY / (rect.height / 2)) * 10;
    const tiltY = (mouseX / (rect.width / 2)) * 10;

    setRotateX(tiltX);
    setRotateY(tiltY);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  return (
    <section id='demo' className='py-24 md:py-32'>
      <div className='mx-auto max-w-6xl px-6'>
        <motion.div
          className='flex flex-col items-center text-center'
          variants={fadeInUp}
          initial='hidden'
          whileInView='visible'
          viewport={{ once: true }}
        >
          <h2 className='text-3xl font-bold text-[#1F2937] md:text-4xl'>
            See it in action
          </h2>
          <p className='mt-4 text-[#6B7280] max-w-lg'>
            Scan the QR or tap the link to browse a real live menu — with
            ordering, multilingual support, and real-time updates.
          </p>

          {/* 3D Tilt Card */}
          <div className='mt-10 mb-6' style={{ perspective: '800px' }}>
            <div
              ref={cardRef}
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={handleMouseLeave}
              className='relative cursor-pointer'
              style={{
                transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                transition: isHovered ? 'none' : 'transform 0.5s ease-out',
              }}
            >
              {/* Cast shadow */}
              <div
                className='absolute -bottom-2 left-1/2 -translate-x-1/2 w-[200px] h-4 bg-[#D97706]/10 blur-xl rounded-full transition-all duration-300'
                style={{
                  transform: `translateX(${rotateY * 0.5}px) translateY(${Math.abs(rotateX) * 0.3}px)`,
                  width: isHovered ? '220px' : '200px',
                  opacity: isHovered ? 0.6 : 0.3,
                }}
              />

              {/* The QR card */}
              <div className='relative rounded-2xl overflow-hidden shadow-2xl shadow-amber-600/10 ring-1 ring-[#E8DFD1]'>
                <Image
                  src='/assets/qr-card-yangnan_1.png'
                  alt='Qorobi QR menu card on a restaurant table'
                  width={400}
                  height={300}
                  className='w-[320px] h-auto object-cover md:w-[400px]'
                />
                {/* Hover shine effect */}
                <div
                  className={`absolute inset-0 bg-linear-to-tr from-white/0 via-white/10 to-white/0 pointer-events-none transition-opacity duration-300 ${
                    isHovered ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            </div>
          </div>

          <p className='text-xs text-[#9CA3AF] mb-6'>
            Scan the QR or click the link below
          </p>

          <a
            href='https://qorobi.vercel.app/m/yangnan'
            target='_blank'
            rel='noopener noreferrer'
          >
            <Button
              variant='outline'
              className='h-11 rounded-xl border-[#E8DFD1] text-[#6B7280] hover:bg-[#F5EFE6] hover:text-[#1F2937]'
            >
              Open demo menu
              <ExternalLink className='ml-2 h-4 w-4' />
            </Button>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
