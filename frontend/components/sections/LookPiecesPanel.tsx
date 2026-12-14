'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Plus, ShoppingBag } from 'lucide-react';
import { useRef } from 'react';
import type { Look, Product } from '@/types';
import { cn, formatBDT, pieceLabel } from '@/lib/utils';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';
import { toast } from '@/store/toast';
import { flyToBag } from '@/lib/fly-to-bag';
import { useMounted } from '@/hooks/useMounted';
import { Media } from '@/components/ui/Media';
import { Button } from '@/components/ui/Button';

const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
};
const row = {
  hidden: { opacity: 0, x: 24, filter: 'blur(4px)' },
  show: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, x: -16, transition: { duration: 0.18 } },
};

export function LookPiecesPanel({ look, className }: { look: Look | undefined; className?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const add = useCart((s) => s.add);
  const addMany = useCart((s) => s.addMany);
  const wishItems = useWishlist((s) => s.items);
  const toggleWish = useWishlist((s) => s.toggle);
  const mounted = useMounted();

  if (!look) return <div className={cn('glass min-h-[520px] animate-pulse rounded-card-lg', className)} />;

  const thumbOf = (id: string) => panel.current?.querySelector<HTMLElement>(`[data-piece-thumb="${id}"]`) ?? null;

  const addOne = (p: Product) => {
    add(p);
    flyToBag(thumbOf(p.id), p.images[0] ?? '');
    toast({ title: `${p.name} added`, body: formatBDT(p.price), image: p.images[0] });
  };

  const addLook = () => {
    const products = look.items.map((i) => i.product);
    addMany(products, `look:${look.slug}`);
    products.forEach((p, i) => flyToBag(thumbOf(p.id), p.images[0] ?? '', i * 0.09));
    toast({ title: `${look.name} — full look added`, body: `${products.length} pieces · ${formatBDT(look.total)}`, image: look.items[0]?.product.images[0] });
  };

  return (
    <div ref={panel} className={cn('glass flex flex-col rounded-card-lg p-5', className)}>
      <header className="mb-4 flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="overline !tracking-[0.22em]">The pieces</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.h3
              key={look.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="mt-1 truncate font-heading text-xl font-semibold"
            >
              {look.name}
            </motion.h3>
          </AnimatePresence>
        </div>
        <span className="shrink-0 rounded-full bg-ink/5 px-2.5 py-1 text-xs font-medium text-muted">{look.items.length} pieces</span>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ul key={look.id} variants={list} initial="hidden" animate="show" exit="exit" className="-mx-1 flex-1 space-y-1.5">
          {look.items.map(({ product: p }) => {
            const wished = mounted && wishItems.some((w) => w.productId === p.id);
            return (
              <motion.li key={p.id} variants={row} className="group flex items-center gap-3 rounded-2xl p-1.5 transition-colors hover:bg-white/80">
                <span data-piece-thumb={p.id} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#efe9e2] ring-1 ring-ink/5">
                  <Media src={p.images[0] ?? ''} alt={p.name} fill sizes="56px" className="object-cover transition-transform duration-500 ease-silk group-hover:scale-110" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{pieceLabel(p)}</p>
                  <p className="truncate font-heading text-[14px] font-semibold leading-tight">{p.name}</p>
                  <p className="font-heading text-[13px] tabular-nums text-crimson">{formatBDT(p.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const now = toggleWish(p);
                    toast({ title: now ? 'Saved to wishlist' : 'Removed from wishlist', body: p.name, image: p.images[0] });
                  }}
                  aria-pressed={wished}
                  aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
                  className={cn(
                    'grid h-9 w-9 place-items-center rounded-full transition-all duration-300',
                    wished ? 'bg-crimson/10 text-crimson' : 'text-ink/40 hover:bg-ink/5 hover:text-crimson',
                  )}
                >
                  <Heart className={cn('h-[17px] w-[17px] transition-transform', wished && 'scale-110 fill-current')} />
                </button>
                <button
                  type="button"
                  onClick={() => addOne(p)}
                  aria-label={`Add ${p.name} to bag`}
                  className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white transition-all duration-300 hover:rotate-90 hover:bg-crimson active:scale-90"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </motion.li>
            );
          })}
        </motion.ul>
      </AnimatePresence>

      <footer className="mt-4 border-t border-ink/10 px-1 pt-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="font-accent text-[15px] italic text-muted">Complete the look</span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={look.total}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="font-heading text-2xl font-semibold tabular-nums"
            >
              {formatBDT(look.total)}
            </motion.span>
          </AnimatePresence>
        </div>
        <Button className="w-full" arrow icon={<ShoppingBag className="h-4 w-4" aria-hidden />} onClick={addLook}>
          Add full look to bag
        </Button>
      </footer>
    </div>
  );
}
