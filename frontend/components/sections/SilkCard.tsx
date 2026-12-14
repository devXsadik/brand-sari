'use client';

import { Plus } from 'lucide-react';
import { useRef, type MutableRefObject } from 'react';
import type { Product } from '@/types';
import { formatBDT } from '@/lib/utils';
import { useCart } from '@/store/cart';
import { toast } from '@/store/toast';
import { flyToBag } from '@/lib/fly-to-bag';
import { Media } from '@/components/ui/Media';

const MAX_TILT = 10;

/** Font size for the giant condensed name so long names still fit the card. */
function nameSize(name: string) {
  const longest = Math.max(...name.split(' ').map((w) => w.length));
  return `clamp(30px, ${Math.min(15, 84 / Math.max(longest, 4))}cqw, 72px)`;
}

export function SilkCard({
  product,
  index,
  active,
  dragging,
}: {
  product: Product;
  index: number;
  active: boolean;
  dragging: MutableRefObject<boolean>;
}) {
  const tilt = useRef<HTMLDivElement>(null);
  const add = useCart((s) => s.add);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onMove = (e: React.PointerEvent) => {
    const el = tilt.current;
    if (!el || reduce || e.pointerType !== 'mouse' || dragging.current) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(px - 0.5) * 2 * MAX_TILT}deg`);
    el.style.setProperty('--rx', `${(0.5 - py) * 2 * MAX_TILT}deg`);
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
    el.style.setProperty('--glare', '1');
  };
  const reset = () => {
    const el = tilt.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--glare', '0');
  };

  const onAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    add(product);
    flyToBag(e.currentTarget.closest('[data-silk-card]')?.querySelector('[data-silk-model]') ?? e.currentTarget, product.images[0] ?? '');
    toast({ title: `${product.name} added`, body: `${product.fabric} · ${formatBDT(product.price)}`, image: product.images[0] });
  };

  const words = product.name.split(' ');

  return (
    <div data-silk-card data-silk-idx={index} className="h-full w-full [perspective:900px]">
      {/* press layer: scales down while held */}
      <div className="h-full w-full transition-transform duration-300 ease-silk active:scale-[0.96]">
        {/* tilt layer */}
        <div
          ref={tilt}
          onPointerMove={onMove}
          onPointerLeave={reset}
          className="relative h-full w-full overflow-hidden rounded-card-lg shadow-[0_40px_70px_-30px_rgba(0,0,0,.45)] [container-type:inline-size] [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] [transition:transform_.5s_cubic-bezier(.22,1,.36,1)] hover:[transition:transform_.12s_linear]"
          // the card colour, toned down toward a deep umber so a row of cards reads as one palette
          style={{ backgroundColor: `color-mix(in oklab, ${product.cardColor ?? '#8c1626'} 62%, #2a140e)` }}
        >
          {/* light falloff */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,255,255,.22),transparent_60%)]" />

          {/* giant name behind the model */}
          <p
            aria-hidden
            className="absolute inset-x-0 top-[8%] select-none px-[6%] text-center font-serif font-medium italic leading-[0.86] tracking-[-0.01em] text-[#f6ecdc]/90"
            style={{ fontSize: nameSize(product.name) }}
          >
            {words.map((w, i) => (
              <span key={i} className="block">
                {w}
              </span>
            ))}
          </p>

          <span className="absolute inset-x-0 top-4 z-10 text-center text-[9.5px] font-medium uppercase tracking-[0.3em] text-[#f6ecdc]/70">
            {product.fabric}
          </span>

          {/* model cut-out */}
          <div data-silk-model className="absolute inset-x-0 bottom-0 top-[30%] [transform:translateZ(40px)]">
            {product.cutoutImage && (
              <Media
                src={product.cutoutImage}
                alt={`${product.name} ${product.fabric ?? ''} saree`}
                fill
                draggable={false}
                sizes="320px"
                className="pointer-events-none object-contain object-bottom drop-shadow-[0_20px_25px_rgba(0,0,0,.35)]"
              />
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />

          {/* glare */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[var(--glare,0)] mix-blend-overlay transition-opacity duration-300"
            style={{ background: 'radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,.75), transparent 45%)' }}
          />

          <div className="absolute inset-x-4 bottom-4 z-10 flex items-end justify-between [transform:translateZ(60px)]">
            <div className="text-white">
              <p className="font-accent text-[13px] italic opacity-80">{product.category?.name}</p>
              <p className="mt-0.5 text-[15px] tabular-nums tracking-wide">{formatBDT(product.price)}</p>
            </div>
            <button
              type="button"
              data-add
              onClick={onAdd}
              tabIndex={active ? 0 : -1}
              aria-label={`Add ${product.name} to bag`}
              className="grid h-11 w-11 place-items-center rounded-full border border-[#f6ecdc]/40 text-[#f6ecdc] backdrop-blur-sm transition-all duration-300 hover:rotate-90 hover:border-transparent hover:bg-[#f6ecdc] hover:text-maroon-deep active:scale-90"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
