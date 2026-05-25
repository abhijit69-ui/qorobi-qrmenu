'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { SUPPORTED_LANGUAGES } from '@/lib/constants';

interface LanguageSwitcherProps {
  currentLang: string;
}

export function LanguageSwitcher({ currentLang }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(code: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('lang', code);
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className='flex items-center gap-1 flex-wrap'>
      {SUPPORTED_LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          onClick={() => handleChange(lang.code)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
            currentLang === lang.code
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-white/80 hover:text-white hover:bg-white/20'
          }`}
        >
          <span>{lang.flag}</span>
          <span className='hidden sm:inline'>{lang.label}</span>
        </button>
      ))}
    </div>
  );
}
