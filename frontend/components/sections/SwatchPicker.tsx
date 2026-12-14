'use client';

import { motion } from 'framer-motion';
import type { Product } from '@/types';
import { cn, formatBDT } from '@/lib/utils';

export const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/** Round fabric swatches; selected ones get a gold ring and their slot numeral. */
export function SwatchPicker({
  products,
  slots,
  onPick,
  className,
}: {
  products: Product[];
  slots: (string | null)[];
  onPick: (p: Product) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label="Fabric swatches" className={cn('no-scrollbar flex gap-3 overflow-x-auto px-1 py-3 lg:flex-wrap lg:justify-center lg:overflow-visible', className)}>
      {products.map((p) => {
        const slot = slots.indexOf(p.id);
        const on = slot >= 0;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p)}
            aria-pressed={on}
            aria-label={`${p.name}, ${p.fabric}, ${formatBDT(p.price)}${on ? `, chosen as silk ${ROMAN[slot]}` : ''}`}
            title={`${p.name} · ${formatBDT(p.price)}`}
            data-swatch={p.id}
            className="group relative shrink-0"
          >
            <span
              className={cn(
                'block h-14 w-14 rounded-full bg-[length:44px] saturate-[0.8] group-hover:saturate-100 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08),0_8px_16px_-8px_rgba(0,0,0,.35)] transition-all duration-300 ease-silk group-hover:-translate-y-1 sm:h-[60px] sm:w-[60px]',
                on && 'ring-[3px] ring-gold ring-offset-[3px] ring-offset-bg',
              )}
              style={{ backgroundImage: `url("${p.fabricTexture}")` }}
            />
            {on && (
              <motion.span
                layoutId={`weave-badge-${slot}`}
                className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-maroon px-1 font-accent text-[11px] font-semibold italic text-gold ring-2 ring-bg"
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
              >
                {ROMAN[slot]}
              </motion.span>
            )}
          </button>
        );
      })}
    </div>
  );
}
