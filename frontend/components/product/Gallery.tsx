'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Play, ZoomIn } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import { Media } from '@/components/ui/Media';

/**
 * Main image with pointer-follow zoom (hover on desktop, tap to toggle on touch)
 * and a thumbnail rail. Optional "drape" tile opens the story film.
 */
export function Gallery({
  images,
  name,
  tint,
  drape,
}: {
  images: string[];
  name: string;
  tint?: string | null;
  drape?: { poster: string; onPlay: () => void };
}) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const reduce = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const src = images[i] ?? '';
  const contain = i === 0; // first image is the flat-lay; the rest are full-bleed

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const onRailKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + images.length) % images.length;
    setI(n);
    rail.current?.querySelectorAll<HTMLButtonElement>('[data-thumb]')[n]?.focus();
  };

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:gap-4">
      <div
        ref={rail}
        role="tablist"
        aria-label="Product images"
        aria-orientation="vertical"
        onKeyDown={onRailKey}
        className="no-scrollbar flex gap-2.5 overflow-x-auto lg:max-h-[min(76vh,700px)] lg:w-20 lg:flex-col lg:overflow-y-auto"
      >
        {images.map((img, n) => (
          <button
            key={img}
            data-thumb
            type="button"
            role="tab"
            aria-selected={n === i}
            aria-label={`Image ${n + 1} of ${images.length}`}
            tabIndex={n === i ? 0 : -1}
            onClick={() => setI(n)}
            className={cn(
              'relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-2xl bg-[#f3eee8] ring-2 ring-offset-2 ring-offset-bg transition lg:w-full',
              n === i ? 'ring-crimson' : 'ring-transparent opacity-70 hover:opacity-100',
            )}
          >
            <Media src={img} alt="" fill sizes="80px" className={n === 0 ? 'object-contain p-1' : 'object-cover'} />
          </button>
        ))}
        {drape && (
          <button
            type="button"
            onClick={drape.onPlay}
            aria-label="Watch the drape film"
            className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-2xl bg-maroon lg:w-full"
          >
            <Media src={drape.poster} alt="" fill sizes="80px" className="object-cover opacity-70" />
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-crimson">
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>
            </span>
          </button>
        )}
      </div>

      <div
        className={cn('relative aspect-[4/5] min-w-0 flex-1 overflow-hidden rounded-card-lg lg:aspect-auto lg:h-[min(76vh,700px)]', zoom ? 'cursor-zoom-out' : 'cursor-zoom-in')}
        style={{ background: `radial-gradient(110% 80% at 50% 25%, ${tint ?? '#efe6d6'}40, #f3eee8 70%)` }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && !reduce && setZoom(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setZoom(false)}
        onPointerMove={move}
        onClick={(e) => {
          if ((e.nativeEvent as globalThis.PointerEvent).pointerType !== 'mouse') setZoom((z) => !z);
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={src} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: zoom ? 'scale(2)' : 'scale(1)', transformOrigin: origin }}>
              <Media src={src} alt={`${name} — image ${i + 1}`} fill priority={i === 0} sizes="(min-width:1024px) 50vw, 100vw" className={contain ? 'object-contain p-8' : 'object-cover'} />
            </div>
          </motion.div>
        </AnimatePresence>
        <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-ink/70 backdrop-blur">
          <ZoomIn className="h-3.5 w-3.5" aria-hidden /> <span className="hidden sm:inline">Hover</span>
          <span className="sm:hidden">Tap</span> to zoom
        </span>
      </div>
    </div>
  );
}
