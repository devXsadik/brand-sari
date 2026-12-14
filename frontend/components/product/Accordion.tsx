'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Accordion({ items, defaultOpen = 0 }: { items: { title: string; body: ReactNode }[]; defaultOpen?: number }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId();
  return (
    <div className="divide-y divide-ink/10 border-y border-ink/10">
      {items.map((it, n) => {
        const isOpen = open === n;
        return (
          <div key={it.title}>
            <h3>
              <button
                type="button"
                id={`${base}-h${n}`}
                aria-expanded={isOpen}
                aria-controls={`${base}-p${n}`}
                onClick={() => setOpen(isOpen ? null : n)}
                className="flex w-full items-center justify-between py-4 text-left font-heading text-[15px] font-semibold"
              >
                {it.title}
                <Plus className={cn('h-4 w-4 transition-transform duration-300', isOpen && 'rotate-45')} aria-hidden />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`${base}-p${n}`}
                  role="region"
                  aria-labelledby={`${base}-h${n}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-5 text-[15px] leading-relaxed text-muted">{it.body}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
