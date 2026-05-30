'use client';

import { Monitor, Moon, Sun, Palette } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/stores/theme-store';
import { Section } from './section';

const options = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

export function AppearanceSection() {
  const { theme, setTheme } = useThemeStore();

  return (
    <Section id='appearance' icon={Palette} title='Appearance' description='Choose your preferred color theme.'>
      <div className='flex gap-3'>
        {options.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type='button'
            onClick={() => setTheme(value)}
            className={cn(
              'flex flex-col items-center gap-2 rounded-lg border px-5 py-4 text-xs font-medium transition-colors',
              theme === value
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
            )}
          >
            <Icon className='w-5 h-5' />
            {label}
          </button>
        ))}
      </div>
    </Section>
  );
}
