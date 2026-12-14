'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useCart, cartSubtotal } from '@/store/cart';
import { lockScroll } from '@/lib/lenis';
import { formatBDT } from '@/lib/utils';
import { Media } from '@/components/ui/Media';
import { LinkButton } from '@/components/ui/Button';

export function CartDrawer() {
  const { lines, open, setOpen, setQty, remove } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const subtotal = cartSubtotal(lines);

  useEffect(() => {
    if (!open) return;
    const release = lockScroll();
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-maroon-deep/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            className="fixed bottom-[calc(var(--marquee-h)+8px)] right-2 top-2 z-[81] flex w-[min(440px,calc(100vw-16px))] flex-col overflow-hidden rounded-[28px] bg-bg shadow-lift"
            initial={{ x: '110%' }}
            animate={{ x: 0 }}
            exit={{ x: '110%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            data-lenis-prevent
          >
            <header className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <h2 className="font-heading text-xl font-semibold">
                Your <span className="text-accent-grad">bag</span>
              </h2>
              <button ref={closeRef} onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full bg-ink/5 hover:bg-ink/10" aria-label="Close bag">
                <X className="h-5 w-5" />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <ShoppingBag className="h-10 w-10 text-ink/25" />
                <p className="font-heading text-lg font-semibold">Your bag is empty</p>
                <p className="max-w-[260px] text-sm text-muted">Try a look or pick a silk. Anything you add will wait here.</p>
              </div>
            ) : (
              <ul className="flex-1 space-y-3 overflow-y-auto p-4">
                <AnimatePresence initial={false}>
                  {lines.map((l) => (
                    <motion.li
                      key={l.key}
                      layout
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -30, height: 0, marginTop: 0 }}
                      className="flex gap-3 rounded-2xl bg-white p-2.5 shadow-sm"
                    >
                      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#efe9e2]">
                        {l.image && <Media src={l.image} alt={l.name} fill sizes="80px" className="object-cover" />}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-heading text-sm font-semibold">{l.name}</p>
                            {l.bundleId && (
                              <p className="text-[11px] font-medium uppercase tracking-wider text-crimson">
                                {l.bundleId.startsWith('look:') ? 'Part of a look' : 'Weave bundle'}
                              </p>
                            )}
                          </div>
                          <button onClick={() => remove(l.key)} className="p-1 text-muted hover:text-crimson" aria-label={`Remove ${l.name}`}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex items-center rounded-full bg-ink/5">
                            <button onClick={() => setQty(l.key, l.qty - 1)} className="grid h-8 w-8 place-items-center" aria-label="Decrease quantity">
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm tabular-nums">{l.qty}</span>
                            <button onClick={() => setQty(l.key, l.qty + 1)} className="grid h-8 w-8 place-items-center" aria-label="Increase quantity">
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="font-heading text-sm font-semibold tabular-nums">{formatBDT(l.price * l.qty)}</span>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            {lines.length > 0 && (
              <footer className="space-y-4 border-t border-ink/10 bg-white/60 p-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted">Subtotal</span>
                  <span className="font-heading text-2xl font-semibold tabular-nums">{formatBDT(subtotal)}</span>
                </div>
                <p className="text-xs text-muted">Delivery and bundle discounts are calculated at checkout.</p>
                <div className="grid grid-cols-2 gap-2">
                  <LinkButton href="/cart" variant="ghost" onClick={() => setOpen(false)}>View bag</LinkButton>
                  <LinkButton href="/checkout" arrow onClick={() => setOpen(false)}>Checkout</LinkButton>
                </div>
                <Link href="/shop" onClick={() => setOpen(false)} className="block text-center text-xs text-muted underline-offset-4 hover:underline">
                  Continue shopping
                </Link>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
