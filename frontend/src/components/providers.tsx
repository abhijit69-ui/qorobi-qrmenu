'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from 'next-themes';
import { TooltipProvider } from './ui/tooltip';
import { AxiosError } from 'axios';
import { useThemeStore } from '@/stores/theme-store';

/** Syncs the persisted zustand theme into next-themes on mount and on change. */
function ThemeSync() {
  const { setTheme } = useTheme();
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => { setTheme(theme); }, [theme, setTheme]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: (failureCount, error) => {
              if ((error as AxiosError)?.response?.status === 401) return false;
              return failureCount < 1;
            },
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <ThemeProvider attribute='class' defaultTheme='light' disableTransitionOnChange>
      <ThemeSync />
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>{children}</TooltipProvider>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
