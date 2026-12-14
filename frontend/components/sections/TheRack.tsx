'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, Draggable } from '@/lib/gsap';
import { useFacets, useRack } from '@/lib/queries';
import { scrollVelocity } from '@/lib/scroll-velocity';
import { useInView } from '@/hooks/useInView';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import type { Product } from '@/types';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { HangingSaree } from './HangingSaree';

// pendulum constants (per 60fps frame)
const STIFFNESS = 0.035;
const DAMPING = 0.075;
const MAX_ANGLE = 24;

type Swing = { angle: number; vel: number };

export function TheRack() {
  const [filter, setFilter] = useState('all');
  const { data: facets = [] } = useFacets();
  const { data: products, isError } = useRack(filter);
  const [shown, setShown] = useState<Product[]>([]);
  const reduce = useReducedMotion();

  const section = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const swings = useRef<Swing[]>([]);
  const drag = useRef<Draggable | null>(null);
  const dragged = useRef(false);
  const lastX = useRef(0);
  const animating = useRef(false);
  const entering = useRef(false);
  const inView = useInView(section, '100px 0px');

  // ------------------------------------------------------------ physics
  const nudge = useCallback((i: number, dir: number, strength = 1.6) => {
    const s = swings.current[i];
    if (s) s.vel += dir * strength;
  }, []);

  useEffect(() => {
    if (!inView || reduce) return;
    const tick = () => {
      const x = track.current ? (gsap.getProperty(track.current, 'x') as number) : 0;
      const railV = x - lastX.current; // px/frame
      lastX.current = x;
      const sv = scrollVelocity();

      swings.current.forEach((s, i) => {
        // rail moving right → garments lag → bottom trails left → positive rotation
        s.vel += railV * 0.045;
        // page scroll stirs the rack, alternating so it doesn't move as one sheet
        s.vel += sv * 0.012 * (i % 2 ? 1 : -0.7);
        s.vel += -STIFFNESS * s.angle - DAMPING * s.vel;
        s.angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, s.angle + s.vel));
        const el = slots.current[i]?.firstElementChild as HTMLElement | null;
        if (el) el.style.transform = `rotate(${s.angle.toFixed(3)}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [inView, reduce]);

  // first time the rack scrolls into view, give it a little life
  const greeted = useRef(false);
  useEffect(() => {
    if (!inView || greeted.current || !shown.length) return;
    greeted.current = true;
    swings.current.forEach((s, i) => (s.vel += 1.4 + (i % 4) * 0.35));
  }, [inView, shown.length]);

  // ------------------------------------------------------------ drag
  const bounds = useCallback(() => {
    const vw = viewport.current?.offsetWidth ?? 0;
    const tw = track.current?.scrollWidth ?? 0;
    return { minX: Math.min(0, vw - tw), maxX: 0 };
  }, []);

  useEffect(() => {
    if (!track.current) return;
    [drag.current] = Draggable.create(track.current, {
      type: 'x',
      trigger: viewport.current,
      inertia: true,
      edgeResistance: 0.85,
      dragClickables: true, // garments are links; we cancel the click after a real drag
      minimumMovement: 6,
      allowNativeTouchScrolling: true,
      bounds: bounds(),
      onPress() {
        document.body.style.userSelect = 'none';
      },
      onDragStart() {
        dragged.current = true;
      },
      onRelease() {
        document.body.style.userSelect = '';
        setTimeout(() => (dragged.current = false), 50);
      },
    });
    const onResize = () => drag.current?.applyBounds(bounds());
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      drag.current?.kill();
    };
  }, [bounds]);

  const moveBy = (dir: number) => {
    if (!track.current) return;
    const step = (slots.current[0]?.offsetWidth ?? 200) * 3;
    const { minX, maxX } = bounds();
    const x = gsap.getProperty(track.current, 'x') as number;
    gsap.to(track.current, {
      x: Math.max(minX, Math.min(maxX, x - dir * step)),
      duration: 0.9,
      ease: 'power3.out',
      onComplete: () => drag.current?.update(),
    });
  };

  /** Keyboard focus: keep the focused garment inside the visible rail. */
  const focusItem = (i: number) => {
    const el = slots.current[i];
    if (!el || !viewport.current || !track.current) return;
    const vw = viewport.current.offsetWidth;
    const x = gsap.getProperty(track.current, 'x') as number;
    const left = el.offsetLeft + x;
    if (left >= 0 && left + el.offsetWidth <= vw) return;
    const { minX, maxX } = bounds();
    const target = Math.max(minX, Math.min(maxX, -(el.offsetLeft - vw / 2 + el.offsetWidth / 2)));
    gsap.to(track.current, { x: target, duration: 0.6, ease: 'power3.out', onComplete: () => drag.current?.update() });
  };

  // ------------------------------------------------------------ filter change: slide off → swap → slide in
  const idsOf = (ps?: Product[]) => (ps ?? []).map((p) => p.id).join(',');

  useEffect(() => {
    if (!products || idsOf(products) === idsOf(shown) || animating.current) return;
    const current = slots.current.filter(Boolean) as HTMLDivElement[];
    if (!shown.length || reduce || !current.length) {
      // first fill (or reduced motion): no slide-in; the rack swings when it scrolls into view
      entering.current = false;
      setShown(products);
      return;
    }
    animating.current = true;
    gsap.to(current, {
      x: -(window.innerWidth * 1.1),
      duration: 0.55,
      ease: 'power2.in',
      stagger: { each: 0.025, from: 'start' },
      onStart: () => current.forEach((_, i) => nudge(i, -1, 3)),
      onComplete: () => {
        animating.current = false;
        entering.current = true;
        setShown(products);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, shown, reduce, nudge]);

  // after a swap: reset physics + rail, slide the new garments in from the right, swinging
  useLayoutEffect(() => {
    swings.current = shown.map(() => ({ angle: 0, vel: 0 }));
    slots.current.length = shown.length;
    if (!track.current) return;
    gsap.set(track.current, { x: 0 });
    lastX.current = 0;
    drag.current?.applyBounds(bounds());
    drag.current?.update();

    const els = slots.current.filter(Boolean) as HTMLDivElement[];
    if (!entering.current || !els.length) {
      gsap.set(els, { x: 0 });
      return;
    }
    entering.current = false;
    gsap.fromTo(
      els,
      { x: window.innerWidth * 0.9 },
      {
        x: 0,
        duration: 1.05,
        ease: 'power3.out',
        stagger: 0.045,
        onStart: () => swings.current.forEach((s, i) => (s.vel = 2.2 + (i % 3) * 0.4)),
      },
    );
  }, [shown, bounds]);

  return (
    <section ref={section} id="the-rack" aria-labelledby="rack-title" className="relative py-20 sm:py-28">
      <div className="container-x">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <SectionHeading id="rack-title" lead="Every silk," accent="on the rail." />
            <p className="mt-4 max-w-md text-[17px] text-muted">Drag the rail. Hover a piece to pull it forward and read its tag.</p>
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            <RailArrow dir={-1} onClick={() => moveBy(-1)} />
            <RailArrow dir={1} onClick={() => moveBy(1)} />
          </div>
        </div>

        {/* filter chips */}
        <div role="tablist" aria-label="Filter the rack" className="no-scrollbar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" data-lenis-prevent-touch>
          {facets.map((f) => {
            const on = f.key === filter;
            return (
              <button
                key={f.key}
                role="tab"
                aria-selected={on}
                disabled={f.count === 0}
                onClick={() => setFilter(f.key)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 font-heading text-[13px] font-medium transition-all duration-300 disabled:opacity-40',
                  on ? 'border-maroon bg-maroon text-white shadow-[0_10px_24px_-12px_rgb(107_15_26/0.8)]' : 'border-ink/12 bg-white/60 text-ink hover:border-ink/30',
                )}
              >
                {f.label}
                <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', on ? 'bg-gold text-maroon-deep' : 'bg-ink/5 text-muted')}>{f.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* the rail */}
      <div
        ref={viewport}
        className="relative mt-10 cursor-grab touch-pan-y select-none overflow-hidden pb-6 pt-3 [--rack-item-w:136px] active:cursor-grabbing sm:[--rack-item-w:160px] lg:[--rack-item-w:178px]"
        role="region"
        aria-label="The rack"
      >
        {/* brackets + bar */}
        <div className="pointer-events-none absolute inset-x-0 top-[18px] z-0 h-[7px] rounded-full bg-[linear-gradient(180deg,#f4f5f8_0%,#9ea3ad_45%,#6f747e_55%,#c9ccd3_100%)] shadow-[0_6px_10px_-4px_rgba(0,0,0,.35)]" />
        <div className="pointer-events-none absolute left-[3%] top-0 z-0 h-8 w-2 rounded-b bg-gradient-to-r from-[#7c818a] to-[#c9ccd3]" />
        <div className="pointer-events-none absolute right-[3%] top-0 z-0 h-8 w-2 rounded-b bg-gradient-to-r from-[#7c818a] to-[#c9ccd3]" />

        {isError && <p className="py-40 text-center text-muted">The rack is empty right now. Is the API running?</p>}

        <div ref={track} className="relative z-10 flex w-max gap-1 px-[max(20px,calc((100vw-1320px)/2+48px))] sm:gap-3">
          {shown.map((p, i) => (
            <HangingSaree
              key={p.id}
              ref={(el) => {
                slots.current[i] = el;
              }}
              product={p}
              index={i}
              dragged={dragged}
              onNudge={nudge}
              onFocusItem={focusItem}
            />
          ))}
        </div>
      </div>

      <div className="container-x mt-2 flex items-center justify-between text-sm text-muted lg:hidden">
        <span>{shown.length} pieces on the rail</span>
        <span className="font-accent italic">swipe to browse →</span>
      </div>
    </section>
  );
}

function RailArrow({ dir, onClick }: { dir: -1 | 1; onClick: () => void }) {
  const Icon = dir < 0 ? ArrowLeft : ArrowRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir < 0 ? 'Slide the rail left' : 'Slide the rail right'}
      className="grid h-12 w-12 place-items-center rounded-full border border-ink/15 bg-white/60 backdrop-blur transition-all duration-300 hover:border-ink hover:bg-ink hover:text-white"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
