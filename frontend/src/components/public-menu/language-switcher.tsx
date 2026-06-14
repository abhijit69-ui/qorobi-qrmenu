'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { SUPPORTED_LANGUAGES } from '@/lib/constants';

interface LanguageSwitcherProps {
  currentLang: string;
}

export function LanguageSwitcher({ currentLang }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  const current = SUPPORTED_LANGUAGES.find((l) => l.code === currentLang) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    setMounted(true);
    // If no ?lang= in the URL (fresh QR scan), restore the last language the
    // diner used on this device. This avoids re-selecting every visit.
    if (!searchParams.get('lang')) {
      const saved = localStorage.getItem('qorobi_lang');
      const valid = SUPPORTED_LANGUAGES.find((l) => l.code === saved);
      if (valid) {
        const params = new URLSearchParams(searchParams.toString());
        params.set('lang', valid.code);
        router.replace(`${pathname}?${params.toString()}`);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleOpen() {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const DROPDOWN_WIDTH = 152; // min-w-[152px]
    // Align right edge of dropdown with right edge of trigger, clamped to 8px from viewport edge
    const rightEdge = window.innerWidth - rect.right;
    setDropdownStyle({
      position: 'fixed',
      top: rect.bottom + 6,
      right: Math.max(rightEdge, 8),
      minWidth: DROPDOWN_WIDTH,
      zIndex: 9999,
    });
    setOpen(true);
  }

  function handleChange(code: string) {
    localStorage.setItem('qorobi_lang', code);
    const params = new URLSearchParams(searchParams.toString());
    params.set('lang', code);
    router.replace(`${pathname}?${params.toString()}`);
    setOpen(false);
  }

  // Close on outside click or scroll
  useEffect(() => {
    if (!open) return;
    function close(e: MouseEvent | TouchEvent) {
      if (
        dropdownRef.current?.contains(e.target as Node) ||
        triggerRef.current?.contains(e.target as Node)
      ) return;
      setOpen(false);
    }
    function onScroll() { setOpen(false); }
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open]);

  const dropdown = mounted && open && createPortal(
    <div
      ref={dropdownRef}
      style={{ ...dropdownStyle, maxHeight: '80vh' }}
      className='bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-y-auto'
    >
      {SUPPORTED_LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          onClick={() => handleChange(lang.code)}
          className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors whitespace-nowrap ${
            lang.code === currentLang
              ? 'bg-gray-50 font-semibold text-gray-900'
              : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <span>{lang.flag}</span>
          <span>{lang.label}</span>
        </button>
      ))}
    </div>,
    document.body,
  );

  return (
    <>
      <button
        ref={triggerRef}
        onClick={open ? () => setOpen(false) : handleOpen}
        className='flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-white text-xs font-medium transition-colors hover:bg-white/30 shrink-0'
        aria-expanded={open}
        aria-haspopup='listbox'
      >
        <span>{current.flag}</span>
        <span>{current.label}</span>
        <svg
          className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`}
          fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={2.5}
        >
          <path strokeLinecap='round' strokeLinejoin='round' d='M19 9l-7 7-7-7' />
        </svg>
      </button>
      {dropdown}
    </>
  );
}
