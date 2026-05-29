'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';

interface SmoothScrollContextValue {
  scrollTo: (target: string, offset?: number) => void;
  progress: number;
  scrollY: number;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  progress: 0,
  scrollY: 0,
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export default function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const [progress, setProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    lenis.on('scroll', (e: Lenis) => {
      setProgress(e.progress);
      setScrollY(e.scroll);
    });

    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  const scrollTo = (target: string, offset = -80) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset });
    }
  };

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, progress, scrollY }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
