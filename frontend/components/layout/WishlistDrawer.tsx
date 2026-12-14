'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, LoaderCircle, ShoppingBag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWishlist, type WishItem } from '@/store/wishlist';
import { lockScroll } from '@/lib/lenis';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { fetchers } from '@/lib/api';
import { addToBag } from '@/lib/bag';
import { formatBDT } from '@/lib/utils';
import { toast } from '@/store/toast';
import { Media } from '@/components/ui/Media';
import { LinkButton } from '@/components/ui/Button';

/** Fetch the live product (price, stock) and move it to the bag. */
export async function moveToBag(item: WishItem, from: Element | null) {
  try {
    const p = await fetchers.product(item.slug);
    if (addToBag(p, 1, from)) useWishlist.getState().remove(item.productId);
  } catch {
    toast({ title: 'This piece is no longer available', body: item.name });
    useWishlist.getState().remove(item.productId);
  }
}

export function WishlistDrawer() {
  const { items, open, setOpen, remove } = useWishlist();
  const panel = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useFocusTrap(panel, open);

  useEffect(() => {
    if (!open) return;
    const release = lockScroll();
    panel.current?.querySelector<HTMLElement>('button')?.focus();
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
          <motion.div className="fixed inset-0 z-[80] bg-maroon-deep/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Wishlist"
            data-lenis-prevent
            className="fixed bottom-[calc(var(--marquee-h)+8px)] right-2 top-2 z-[81] flex w-[min(420px,calc(100vw-16px))] flex-col overflow-hidden rounded-[28px] bg-bg shadow-lift"
            initial={{ x: '110%' }}
            animate={{ x: 0 }}
            exit={{ x: '110%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <header className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <h2 className="font-heading text-xl font-semibold">
                Saved <span className="text-accent-grad">silks</span>
              </h2>
              <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full bg-ink/5 hover:bg-ink/10" aria-label="Close wishlist">
                <X className="h-5 w-5" />
              </button>
            </header>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <Heart className="h-10 w-10 text-ink/25" />
                <p className="font-heading text-lg font-semibold">Nothing saved yet</p>
                <p className="max-w-[260px] text-sm text-muted">Tap the heart on any piece to keep it here for later.</p>
                <LinkButton href="/shop" variant="ghost" onClick={() => setOpen(false)}>
                  Browse the shop
                </LinkButton>
              </div>
            ) : (
              <ul className="flex-1 space-y-3 overflow-y-auto p-4">
                <AnimatePresence initial={false}>
                  {items.map((it) => (
                    <motion.li
                      key={it.productId}
                      layout
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -30 }}
                      className="flex gap-3 rounded-2xl bg-white p-2.5 shadow-sm"
                    >
                      <Link href={`/saree/${it.slug}`} onClick={() => setOpen(false)} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#efe9e2]" data-wish-thumb={it.productId}>
                        {it.image && <Media src={it.image} alt={it.name} fill sizes="80px" className="object-cover" />}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <Link href={`/saree/${it.slug}`} onClick={() => setOpen(false)} className="truncate font-heading text-sm font-semibold hover:underline">
                            {it.name}
                          </Link>
                          <button onClick={() => remove(it.productId)} className="p-1 text-muted hover:text-crimson" aria-label={`Remove ${it.name} from wishlist`}>
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <span className="text-sm text-muted tabular-nums">{formatBDT(it.price)}</span>
                        <button
                          type="button"
                          disabled={busy === it.productId}
                          onClick={async (e) => {
                            setBusy(it.productId);
                            await moveToBag(it, e.currentTarget);
                            setBusy(null);
                          }}
                          className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-crimson px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#b00d27] disabled:opacity-60"
                        >
                          {busy === it.productId ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <ShoppingBag className="h-3.5 w-3.5" />}
                          Move to bag
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
            {items.length > 0 && (
              <footer className="border-t border-ink/10 bg-white/60 p-5">
                <LinkButton href="/wishlist" variant="ghost" className="w-full" onClick={() => setOpen(false)}>
                  Open the full wishlist
                </LinkButton>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
