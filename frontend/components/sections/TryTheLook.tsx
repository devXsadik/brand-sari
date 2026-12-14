'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap, Draggable } from '@/lib/gsap';
import { useLooks } from '@/lib/queries';
import { lockScroll } from '@/lib/lenis';
import { cn, formatBDT } from '@/lib/utils';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Media } from '@/components/ui/Media';
import { LookPiecesPanel } from './LookPiecesPanel';

const DURATION = 0.7;

export function TryTheLook() {
  const { data: looks = [], isError } = useLooks();
  const [active, setActive] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const isDesktop = useIsDesktop();

  const stage = useRef<HTMLDivElement>(null);
  const models = useRef<(HTMLDivElement | null)[]>([]);
  const proxy = useRef<HTMLDivElement | null>(null);
  const drag = useRef<Draggable | null>(null);
  const spacing = useRef(200);
  const activeRef = useRef(0);
  const n = looks.length;

  /** Positions every model for a fractional index `p` (0 … n-1). */
  const render = useCallback(
    (p: number) => {
      models.current.forEach((el, i) => {
        if (!el) return;
        const off = i - p;
        const a = Math.abs(off);
        const scale = a < 1 ? 1 - a * 0.3 : Math.max(0.42, 0.7 - (a - 1) * 0.12);
        // neighbours tuck closer as they shrink
        const x = Math.sign(off) * (a < 1 ? a * spacing.current : spacing.current + (a - 1) * spacing.current * 0.62);
        gsap.set(el, {
          x,
          xPercent: -50,
          scale,
          autoAlpha: a > 3.4 ? 0 : 1 - Math.min(a, 3) * 0.2,
          filter: `blur(${Math.min(a * 2, 4).toFixed(2)}px) saturate(${1 - Math.min(a, 2) * 0.15})`,
          zIndex: 100 - Math.round(a * 10),
        });
      });
      const idx = Math.max(0, Math.min(n - 1, Math.round(p)));
      if (idx !== activeRef.current) {
        activeRef.current = idx;
        setActive(idx);
      }
    },
    [n],
  );

  const xToP = (x: number) => -x / spacing.current;

  const goTo = useCallback(
    (i: number) => {
      if (!proxy.current || !n) return;
      const target = Math.max(0, Math.min(n - 1, i));
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      gsap.to(proxy.current, {
        x: -target * spacing.current,
        duration: reduce ? 0 : DURATION,
        ease: 'power3.out',
        overwrite: true,
        onUpdate: () => render(xToP(gsap.getProperty(proxy.current, 'x') as number)),
        onComplete: () => drag.current?.update(),
      });
    },
    [n, render],
  );

  // Draggable with inertia on an off-DOM proxy; the stage is the trigger
  useEffect(
    () => {
      if (!n || !stage.current) return;
      proxy.current = document.createElement('div');

      const measure = () => {
        const w = stage.current!.offsetWidth;
        spacing.current = w * (window.innerWidth >= 1024 ? 0.25 : 0.4);
        gsap.set(proxy.current, { x: -activeRef.current * spacing.current });
        drag.current?.applyBounds({ minX: -(n - 1) * spacing.current, maxX: 0 });
        render(activeRef.current);
      };

      [drag.current] = Draggable.create(proxy.current, {
        type: 'x',
        trigger: stage.current,
        inertia: true,
        edgeResistance: 0.8,
        dragResistance: 0.1,
        minimumMovement: 6,
        allowNativeTouchScrolling: true,
        bounds: { minX: -(n - 1) * spacing.current, maxX: 0 },
        snap: (x: number) => Math.round(x / spacing.current) * spacing.current,
        onPress() {
          gsap.killTweensOf(proxy.current);
          document.body.style.userSelect = 'none'; // no stray text selection while dragging
        },
        onRelease() {
          document.body.style.userSelect = '';
        },
        onDrag() {
          render(xToP(this.x));
        },
        onThrowUpdate() {
          render(xToP(this.x));
        },
        onClick(e: PointerEvent) {
          const el = (e.target as HTMLElement).closest<HTMLElement>('[data-look-idx]');
          if (el) goTo(Number(el.dataset.lookIdx));
        },
      });

      measure();
      window.addEventListener('resize', measure);
      return () => {
        window.removeEventListener('resize', measure);
        drag.current?.kill();
        drag.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [n],
  );

  // mobile bottom sheet locks scroll
  useEffect(() => {
    if (!sheetOpen) return;
    return lockScroll();
  }, [sheetOpen]);
  useEffect(() => {
    if (isDesktop) setSheetOpen(false);
  }, [isDesktop]);

  const look = looks[active];

  return (
    <section id="try-the-look" aria-labelledby="ttl-title" className="relative py-20 sm:py-28">
      <div className="container-x">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SectionHeading id="ttl-title" lead="Try the" accent="Look." />
            <p className="mt-4 max-w-md text-[17px] text-muted">Eight looks, styled head to toe. Tap a look to see the pieces.</p>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <ArrowBtn dir="prev" disabled={active === 0} onClick={() => goTo(active - 1)} />
            <ArrowBtn dir="next" disabled={active >= n - 1} onClick={() => goTo(active + 1)} />
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
          {/* stage */}
          <div>
            <div
              ref={stage}
              role="region"
              aria-roledescription="carousel"
              aria-label="Looks"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') goTo(active - 1);
                if (e.key === 'ArrowRight') goTo(active + 1);
              }}
              className="relative h-[clamp(420px,64vh,660px)] cursor-grab touch-pan-y select-none overflow-hidden rounded-card-lg active:cursor-grabbing [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]"
            >
              {/* floor */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-[radial-gradient(60%_100%_at_50%_100%,rgb(107_15_26/0.10),transparent_70%)]" />
              <div className="pointer-events-none absolute inset-x-[10%] bottom-[8%] h-px bg-gradient-to-r from-transparent via-ink/15 to-transparent" />

              {isError && <p className="absolute inset-0 grid place-items-center text-muted">Looks are resting. Is the API running?</p>}

              {looks.map((l, i) => (
                <div
                  key={l.id}
                  ref={(el) => {
                    models.current[i] = el;
                  }}
                  data-look-idx={i}
                  className="absolute bottom-[6%] left-1/2 aspect-[2/5] h-[90%] will-change-transform"
                  style={{ transformOrigin: '50% 100%' }}
                  aria-hidden={i !== active}
                >
                  {/* soft floor shadow */}
                  <div className="absolute -bottom-[1.5%] left-1/2 h-[4%] w-[70%] -translate-x-1/2 rounded-[50%] bg-black/25 blur-md" />
                  <div className="group relative h-full w-full transition-transform duration-500 ease-silk hover:-translate-y-3">
                    <Media
                      src={l.modelImage}
                      alt={`${l.name}: ${l.description ?? ''}`}
                      fill
                      draggable={false}
                      sizes="(min-width:1024px) 22vw, 45vw"
                      className="pointer-events-none object-contain object-bottom"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* caption + dots */}
            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={look?.id ?? 'x'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
                    <p className="font-heading text-lg font-semibold">{look?.name ?? '—'}</p>
                    <p className="font-accent text-sm italic text-muted">{look ? `${look.items.length} pieces · ${formatBDT(look.total)}` : ''}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="flex items-center gap-4">
                <div className="hidden gap-1.5 sm:flex" role="tablist" aria-label="Choose a look">
                  {looks.map((l, i) => (
                    <button
                      key={l.id}
                      role="tab"
                      aria-selected={i === active}
                      aria-label={l.name}
                      onClick={() => goTo(i)}
                      className={cn('h-1.5 rounded-full transition-all duration-500 ease-silk', i === active ? 'w-8 bg-crimson' : 'w-1.5 bg-ink/20 hover:bg-ink/40')}
                    />
                  ))}
                </div>
                <span className="font-heading text-sm tabular-nums text-muted">
                  {String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
                </span>
              </div>
            </div>

            {/* mobile controls */}
            <div className="mt-5 flex items-center gap-2 lg:hidden">
              <ArrowBtn dir="prev" disabled={active === 0} onClick={() => goTo(active - 1)} />
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-crimson font-heading text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgb(200_16_46/0.7)]"
              >
                <Layers className="h-4 w-4" /> See the pieces
              </button>
              <ArrowBtn dir="next" disabled={active >= n - 1} onClick={() => goTo(active + 1)} />
            </div>
          </div>

          {/* desktop sticky panel */}
          <div className="hidden lg:block">
            <div className="sticky top-28">
              <LookPiecesPanel look={look} />
            </div>
          </div>
        </div>
      </div>

      {/* mobile bottom sheet */}
      <AnimatePresence>
        {sheetOpen && !isDesktop && (
          <>
            <motion.div className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheetOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Pieces in ${look?.name}`}
              className="fixed inset-x-0 bottom-0 z-[81] max-h-[88svh] overflow-y-auto rounded-t-[28px] bg-bg pb-[calc(var(--marquee-h)+12px)] pt-2"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 110 || info.velocity.y > 600) setSheetOpen(false);
              }}
              data-lenis-prevent
            >
              <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-ink/15" />
              <LookPiecesPanel look={look} className="!border-0 !bg-transparent !shadow-none" />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </section>
  );
}

function ArrowBtn({ dir, ...rest }: { dir: 'prev' | 'next' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const Icon = dir === 'prev' ? ArrowLeft : ArrowRight;
  return (
    <button
      type="button"
      aria-label={dir === 'prev' ? 'Previous look' : 'Next look'}
      className="grid h-12 w-12 place-items-center rounded-full border border-ink/15 bg-white/60 text-ink backdrop-blur transition-all duration-300 hover:border-ink hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
      {...rest}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
