'use client';

import { useEffect, useRef, useState } from 'react';

interface CategoryNavProps {
  categories: { id: string; name: string }[];
  themeColor: string;
}

export function CategoryNav({ categories, themeColor }: CategoryNavProps) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? '');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Observe which category section is in view
    const observers: IntersectionObserver[] = [];

    categories.forEach(({ id }) => {
      const el = document.getElementById(`category-${id}`);
      if (!el) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveId(id);
        },
        { threshold: 0.3, rootMargin: '-80px 0px -60% 0px' },
      );
      observer.observe(el);
      observers.push(observer);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, [categories]);

  function scrollTo(id: string) {
    const el = document.getElementById(`category-${id}`);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 120;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // Auto-scroll the pill into view when active changes
  useEffect(() => {
    const pill = scrollRef.current?.querySelector(`[data-id="${activeId}"]`);
    pill?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [activeId]);

  return (
    <div
      ref={scrollRef}
      className='flex gap-2 overflow-x-auto px-4 py-3 [&::-webkit-scrollbar]:hidden'
      style={{
        scrollbarWidth: 'none',
        maskImage: 'linear-gradient(to right, transparent 0, black 16px, black calc(100% - 24px), transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0, black 16px, black calc(100% - 24px), transparent 100%)',
      }}
    >
      {categories.map(({ id, name }) => (
        <button
          key={id}
          data-id={id}
          onClick={() => scrollTo(id)}
          aria-current={activeId === id ? 'true' : undefined}
          className='shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap'
          style={
            activeId === id
              ? { backgroundColor: themeColor, color: '#fff' }
              : { backgroundColor: '#f3f4f6', color: '#374151' }
          }
        >
          {name}
        </button>
      ))}
    </div>
  );
}
