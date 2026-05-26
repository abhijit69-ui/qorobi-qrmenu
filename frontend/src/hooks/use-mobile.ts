import { useEffect, useState } from 'react';

// "Mobile" here is a shorthand for "below the `lg` breakpoint" — i.e.
// phones and tablet portraits. Below this width we use the touch-first
// layouts (drawer sidebar, bottom-sheet editors, horizontal category
// chips). At and above `lg` we use the permanent sidebar + desktop
// multi-column layouts. Keeping a single boundary across the codebase
// avoids drift between JS gating and the corresponding `lg:*` CSS.
const MOBILE_BREAKPOINT = 1024;

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    mql.addEventListener('change', onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return !!isMobile;
}
