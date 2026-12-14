'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useToast } from '@/store/toast';
import { Media } from './Media';

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-[calc(var(--marquee-h)+16px)] right-4 z-[120] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="glass pointer-events-auto flex items-center gap-3 rounded-2xl p-2.5 pr-3"
          >
            {t.image ? (
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white">
                <Media src={t.image} alt="" fill sizes="48px" className="object-cover" />
              </span>
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-crimson text-white">
                <Check className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-sm font-semibold">{t.title}</p>
              {t.body && <p className="truncate text-xs text-muted">{t.body}</p>}
            </div>
            <button onClick={() => dismiss(t.id)} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
