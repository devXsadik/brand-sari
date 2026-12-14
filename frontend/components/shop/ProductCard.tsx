'use client';

import Link from 'next/link';
import { Eye } from 'lucide-react';
import type { Product } from '@/types';
import { cn, typeLabel } from '@/lib/utils';
import { Media } from '@/components/ui/Media';
import { Price } from '@/components/ui/Price';
import { WishButton } from '@/components/ui/WishButton';

export function stockNote(p: Pick<Product, 'stock'>) {
  if (p.stock <= 0) return { label: 'Sold out', tone: 'bg-ink text-white' };
  if (p.stock <= 3) return { label: `Only ${p.stock} left`, tone: 'bg-gold text-maroon-deep' };
  return null;
}

/** Grid card: second image on hover, wishlist heart, quick view. */
export function ProductCard({ product: p, onQuickView, priority, className }: { product: Product; onQuickView?: (p: Product) => void; priority?: boolean; className?: string }) {
  const second = p.images[1];
  const note = stockNote(p);
  const sale = p.comparePrice && p.comparePrice > p.price ? Math.round((1 - p.price / p.comparePrice) * 100) : 0;

  return (
    <article className={cn('group relative', className)}>
      <div className="relative">
        {/* image link is a mouse/touch target only; the title link below is the focusable one */}
        <Link href={`/saree/${p.slug}`} tabIndex={-1} aria-hidden className="block">
          <div
            className="relative aspect-[4/5] overflow-hidden rounded-card shadow-[0_18px_40px_-24px_rgb(43_43_53/0.45)] transition-shadow duration-500 group-hover:shadow-soft"
            style={{ background: `radial-gradient(120% 90% at 50% 20%, ${p.cardColor ?? '#efe6d6'}33, #f3eee8 70%)` }}
          >
            <Media
              src={p.images[0] ?? p.cutoutImage ?? ''}
              alt=""
              fill
              priority={priority}
              sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw"
              className={cn('object-contain p-3 transition duration-700 ease-silk', second && 'group-hover:scale-[1.04] group-hover:opacity-0')}
            />
            {second && (
              <Media
                src={second}
                alt=""
                fill
                sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw"
                className="scale-[1.06] object-cover opacity-0 transition duration-700 ease-silk group-hover:scale-100 group-hover:opacity-100"
              />
            )}
          </div>
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {p.isBridal && <span className="rounded-full bg-maroon px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">Bridal</span>}
          {sale > 0 && <span className="rounded-full bg-crimson px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white">−{sale}%</span>}
          {note && <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]', note.tone)}>{note.label}</span>}
        </div>
        <WishButton product={p} className="absolute right-3 top-3" />
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(p)}
            aria-label={`Quick view ${p.name}`}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 translate-y-2 items-center gap-2 rounded-full bg-white/95 px-4 py-2 font-heading text-xs font-semibold opacity-0 shadow-soft backdrop-blur transition duration-300 focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden /> Quick view
          </button>
        )}
      </div>
      <Link href={`/saree/${p.slug}`} className="mt-3 flex items-start justify-between gap-3 rounded-lg px-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-crimson/30">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{p.fabric ?? typeLabel[p.type]}</p>
          <h3 className="mt-0.5 truncate font-heading text-[15px] font-semibold">{p.name}</h3>
        </div>
        <Price value={p.price} compare={p.comparePrice} className="shrink-0 text-[15px]" />
      </Link>
    </article>
  );
}
