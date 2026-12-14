'use client';

import Link from 'next/link';
import { forwardRef, type MouseEvent, type MutableRefObject } from 'react';
import type { Product } from '@/types';
import { formatBDT, typeLabel } from '@/lib/utils';
import { Media } from '@/components/ui/Media';

/**
 * One garment on the rail. Three layers so animations never fight:
 *   slot   (forwarded ref) — GSAP x for slide-in / slide-off
 *   swing  [data-swing]    — pendulum rotation around the hook (written by TheRack's ticker)
 *   link                   — hover pull-forward (CSS)
 */
export const HangingSaree = forwardRef<
  HTMLDivElement,
  {
    product: Product;
    index: number;
    dragged: MutableRefObject<boolean>;
    onNudge: (index: number, dir: number) => void;
    onFocusItem: (index: number) => void;
  }
>(function HangingSaree({ product, index, dragged, onNudge, onFocusItem }, ref) {
  const onClick = (e: MouseEvent) => {
    // a drag that ends over a garment must not open it
    if (dragged.current) e.preventDefault();
  };

  return (
    <div ref={ref} className="relative w-[var(--rack-item-w)] shrink-0" data-rack-slot>
      <div data-swing className="origin-top will-change-transform">
        <Link
          href={`/saree/${product.slug}`}
          onClick={onClick}
          onMouseEnter={(e) => onNudge(index, Math.sign(e.movementX) || 1)}
          onFocus={() => onFocusItem(index)}
          draggable={false}
          aria-label={`${product.name}, ${typeLabel[product.type]}, ${formatBDT(product.price)}`}
          className="group relative block aspect-[3/7] w-full origin-top outline-none transition-transform duration-500 ease-silk hover:-translate-y-2.5 hover:scale-105 focus-visible:-translate-y-2.5 focus-visible:scale-105"
        >
          {/* soft shadow the garment casts on the wall */}
          <div className="absolute inset-x-[18%] bottom-[2%] top-[22%] rounded-[40%] bg-black/0 blur-2xl transition-colors duration-500 group-hover:bg-black/15" />
          {product.hangerImage && (
            <Media
              src={product.hangerImage}
              alt=""
              fill
              draggable={false}
              sizes="220px"
              className="pointer-events-none object-contain object-top drop-shadow-[0_18px_18px_rgba(0,0,0,.18)]"
            />
          )}

          {/* price tag hanging from the hanger bar */}
          <span
            aria-hidden
            className="pointer-events-none absolute right-[4%] top-[17%] flex origin-top -rotate-6 flex-col items-center opacity-0 transition-all duration-500 ease-silk group-hover:rotate-3 group-hover:opacity-100 group-focus-visible:rotate-3 group-focus-visible:opacity-100"
          >
            <span className="h-7 w-px bg-ink/40" />
            <span className="relative rounded-lg bg-white px-3 pb-2 pt-3 text-center shadow-soft ring-1 ring-ink/5">
              <span className="absolute left-1/2 top-1 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-ink/20" />
              <span className="block max-w-[120px] truncate font-heading text-[12px] font-semibold leading-tight text-ink">{product.name}</span>
              <span className="block font-heading text-[12px] tabular-nums text-crimson">{formatBDT(product.price)}</span>
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
});
