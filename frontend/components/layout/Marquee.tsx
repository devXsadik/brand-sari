'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMarquee } from '@/lib/queries';
import type { MarqueeItem } from '@/types';

const FALLBACK: MarqueeItem[] = [
  { id: '1', label: 'PURE ZARI', text: 'Silver-core zari woven into every border' },
  { id: '2', label: 'THE LOOMS', text: 'Handwoven in Tangail, one saree at a time' },
  { id: '3', label: 'BRIDAL', text: 'Private fittings in our Dhanmondi salon' },
];

/** A quiet line at the very top of the page: one message at a time, cross-fading. */
export function Announcement() {
  const { data } = useMarquee();
  const items = data?.length ? data : FALLBACK;
  const [i, setI] = useState(0);

  useEffect(() => {
    if (items.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 5000);
    return () => clearInterval(t);
  }, [items.length]);

  const m = items[i % items.length];

  return (
    <div
      role="region"
      aria-label="Announcements"
      aria-live="off"
      className="relative z-[61] flex h-[var(--announce-h)] items-center justify-center overflow-hidden bg-maroon-deep px-4 text-[10.5px] uppercase tracking-[0.26em] text-[#f3e6d0]/85"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={m.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="truncate"
        >
          <span className="text-gold">{m.label}</span>
          <span className="mx-3 text-gold/50" aria-hidden>
            ◆
          </span>
          {m.text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
