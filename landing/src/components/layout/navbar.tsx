'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { NAV_LINKS, SITE } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useSmoothScroll } from '@/components/layout/smooth-scroll-provider';

export default function Navbar() {
  const { scrollTo, scrollY } = useSmoothScroll();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  const isScrolled = scrollY > 50;

  // Track scroll direction for hide/show
  useEffect(() => {
    const goingUp = scrollY < lastScrollY.current;
    const atTop = scrollY < 100;
    setIsVisible(goingUp || atTop);
    lastScrollY.current = scrollY;
  }, [scrollY]);

  return (
    <>
      <motion.header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-colors duration-300',
          isScrolled
            ? 'bg-white/80 backdrop-blur-xl border-b border-[#E8DFD1]'
            : 'bg-transparent',
        )}
        animate={{ y: isVisible ? 0 : -100 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        <div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-6'>
          {/* Logo */}
          <Link href='/' className='flex items-center gap-2'>
            <div className='flex h-8 w-8 items-center justify-center'>
              <Image
                src='/snail.svg'
                alt='Qrmenu'
                width={24}
                height={24}
                className='size-8'
              />
            </div>
            <span className='text-lg font-semibold tracking-tight text-[#1F2937]'>
              {SITE.name}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className='hidden items-center gap-8 md:flex'>
            {NAV_LINKS.map((link) =>
              link.href.startsWith('/#') ? (
                pathname === '/' ? (
                  <button
                    key={link.href}
                    onClick={() => scrollTo(link.href.replace('/#', '#'))}
                    className='text-sm text-[#6B7280] transition-colors hover:text-[#1F2937]'
                  >
                    {link.label}
                  </button>
                ) : (
                  <a
                    key={link.href}
                    href={link.href}
                    className='text-sm text-[#6B7280] transition-colors hover:text-[#1F2937]'
                  >
                    {link.label}
                  </a>
                )
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  className='text-sm text-[#6B7280] transition-colors hover:text-[#1F2937]'
                >
                  {link.label}
                </a>
              ),
            )}
          </nav>

          {/* Desktop CTAs */}
          <div className='hidden items-center gap-3 md:flex'>
            {/* <a
              href={`${SITE.appUrl}/sign-in`}
              className='text-sm text-[#6B7280] transition-colors hover:text-[#1F2937]'
            >
              Sign in
            </a> */}
            <a href={`${SITE.appUrl}/sign-up?plan=growth`}>
              <Button
                variant='default'
                className='h-9 rounded-lg bg-[#D97706] px-4 text-sm font-medium text-white shadow-lg shadow-amber-600/20 hover:bg-[#C68A2B]'
              >
                Start Free Trial
              </Button>
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(true)}
            className='flex items-center justify-center md:hidden'
            aria-label='Open menu'
          >
            <Menu className='h-5 w-5 text-[#6B7280]' />
          </button>
        </div>
      </motion.header>

      {/* Mobile sheet overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className='fixed inset-0 z-60 md:hidden'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Backdrop */}
            <div
              className='absolute inset-0 bg-black/20 backdrop-blur-sm'
              onClick={() => setMobileOpen(false)}
            />
            {/* Sheet */}
            <motion.div
              className='absolute right-0 top-0 h-full w-[280px] bg-white border-l border-[#E8DFD1] p-6'
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            >
              <div className='flex items-center justify-between mb-8'>
                <div className='flex items-center gap-2'>
                  <div className='flex h-7 w-7 items-center justify-center rounded-lg'>
                    <Image
                      src='/snail.svg'
                      alt='Qrmenu'
                      width={20}
                      height={20}
                      className='h-7 w-7'
                    />
                  </div>
                  <span className='text-base font-semibold text-[#1F2937]'>
                    {SITE.name}
                  </span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label='Close menu'
                >
                  <X className='h-5 w-5 text-[#9CA3AF]' />
                </button>
              </div>
              <nav className='flex flex-col gap-4'>
                {NAV_LINKS.map((link) =>
                  link.href.startsWith('/#') ? (
                    pathname === '/' ? (
                      <button
                        key={link.href}
                        onClick={() => {
                          scrollTo(link.href.replace('/#', '#'));
                          setMobileOpen(false);
                        }}
                        className='text-base text-left text-[#4B5563] transition-colors hover:text-[#1F2937]'
                      >
                        {link.label}
                      </button>
                    ) : (
                      <a
                        key={link.href}
                        href={link.href}
                        onClick={() => setMobileOpen(false)}
                        className='text-base text-[#4B5563] transition-colors hover:text-[#1F2937]'
                      >
                        {link.label}
                      </a>
                    )
                  ) : (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className='text-base text-[#4B5563] transition-colors hover:text-[#1F2937]'
                    >
                      {link.label}
                    </a>
                  ),
                )}
              </nav>
              <div className='mt-8 flex flex-col gap-3'>
                {/* <a
                  href={`${SITE.appUrl}/sign-in`}
                  className='text-center text-sm text-[#6B7280] transition-colors hover:text-[#1F2937]'
                >
                  Sign in
                </a> */}
                <a
                  href={`${SITE.appUrl}/sign-up?plan=growth`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Button
                    variant='default'
                    className='w-full h-10 rounded-lg bg-[#D97706] text-sm font-medium text-white shadow-lg shadow-amber-600/20 hover:bg-[#C68A2B]'
                  >
                    Start Free Trial
                  </Button>
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
