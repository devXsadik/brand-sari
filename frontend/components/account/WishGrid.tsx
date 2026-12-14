'use client';

import Link from 'next/link';
import { Heart, LoaderCircle, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useWishlist } from '@/store/wishlist';
import { useMounted } from '@/hooks/useMounted';
import { formatBDT } from '@/lib/utils';
import { Media } from '@/components/ui/Media';
import { LinkButton } from '@/components/ui/Button';
import { moveToBag } from '@/components/layout/WishlistDrawer';

export function WishGrid() {
  const mounted = useMounted();
  const { items, remove } = useWishlist();
  const [busy, setBusy] = useState<string | null>(null);
  if (!mounted) return <div className="min-h-[40vh]" />;

  if (!items.length)
    return (
      <div className="rounded-card-lg border border-dashed border-ink/15 p-12 text-center">
        <Heart className="mx-auto h-10 w-10 text-ink/20" aria-hidden />
        <p className="mt-3 font-heading text-lg font-semibold">Nothing saved yet</p>
        <p className="mt-1 text-muted">Tap the heart on any piece to keep it here.</p>
        <LinkButton href="/shop" arrow className="mt-5">
          Browse the shop
        </LinkButton>
      </div>
    );

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
      {items.map((it) => (
        <li key={it.productId} className="group relative">
          <Link href={`/saree/${it.slug}`} className="block">
            <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-[#f3eee8] shadow-sm">
              {it.image && <Media src={it.image} alt={it.name} fill sizes="(min-width:768px) 30vw, 46vw" className="object-contain p-3 transition duration-500 group-hover:scale-105" />}
            </div>
            <div className="mt-3 flex items-start justify-between gap-2 px-1">
              <p className="truncate font-heading text-[15px] font-semibold">{it.name}</p>
              <span className="shrink-0 font-heading font-semibold tabular-nums">{formatBDT(it.price)}</span>
            </div>
          </Link>
          <button type="button" onClick={() => remove(it.productId)} aria-label={`Remove ${it.name} from wishlist`} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm hover:text-crimson">
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={busy === it.productId}
            onClick={async (e) => {
              setBusy(it.productId);
              await moveToBag(it, e.currentTarget);
              setBusy(null);
            }}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-crimson py-2.5 text-sm font-semibold text-white transition hover:bg-[#b00d27] disabled:opacity-60"
          >
            {busy === it.productId ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
            Move to bag
          </button>
        </li>
      ))}
    </ul>
  );
}
