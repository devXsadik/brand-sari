'use client';

import { useRouter } from 'next/navigation';
import { Hand, MousePointerClick } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap, Draggable } from '@/lib/gsap';
import { usePickASilk } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SilkCard } from './SilkCard';

/**
 * Curved 3D carousel: cards sit on the outside of a cylinder and rotate by their offset.
 * One GSAP Draggable (with inertia) drives a continuous index `p`; everything is derived from it.
 */
export function PickASilk() {
  const router = useRouter();
  const { data: products = [], isError } = usePickASilk();
  const n = products.length;
  const [active, setActive] = useState(0);

  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const proxy = useRef<HTMLDivElement | null>(null);
  const drag = useRef<Draggable | null>(null);
  const dragging = useRef(false);
  const geo = useRef({ step: 320, radius: 1400, cardW: 300 });
  const activeRef = useRef(0);

  const render = useCallback(
    (p: number) => {
      const { step, radius } = geo.current;
      const theta = step / radius; // radians between neighbours
      cards.current.forEach((el, i) => {
        if (!el) return;
        const off = i - p;
        const a = Math.abs(off);
        const ang = off * theta;
        gsap.set(el, {
          x: Math.sin(ang) * radius,
          z: -(1 - Math.cos(ang)) * radius,
          rotationY: (ang * 180) / Math.PI,
          autoAlpha: a > 4.2 ? 0 : 1 - Math.max(0, a - 2.6) * 0.6,
          zIndex: 100 - Math.round(a * 10),
          xPercent: -50,
          yPercent: -50,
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

  const goTo = useCallback(
    (i: number) => {
      if (!proxy.current) return;
      const t = Math.max(0, Math.min(n - 1, i));
      gsap.to(proxy.current, {
        x: -t * geo.current.step,
        duration: 0.8,
        ease: 'power3.out',
        overwrite: true,
        onUpdate: () => render(-(gsap.getProperty(proxy.current, 'x') as number) / geo.current.step),
        onComplete: () => drag.current?.update(),
      });
    },
    [n, render],
  );

  useEffect(
    () => {
      if (!n || !stage.current) return;
      proxy.current = document.createElement('div');

      const measure = () => {
        const vw = window.innerWidth;
        const desktop = vw >= 1024;
        // mobile: ~1.3 cards visible
        const cardW = desktop ? Math.min(320, vw * 0.24) : Math.min(340, vw * 0.7);
        const step = cardW * (desktop ? 1.08 : 1.05);
        geo.current = { cardW, step, radius: desktop ? 1500 : 2200 };
        // clearProps: after a context revert (React strict mode) GSAP can re-parse the old
        // 3D matrix into rotationY: NaN, which freezes every later transform update.
        cards.current.forEach((el) => el && gsap.set(el, { clearProps: 'transform', width: cardW, height: cardW * 1.5 }));
        gsap.set(proxy.current, { x: -activeRef.current * step });
        drag.current?.applyBounds({ minX: -(n - 1) * step, maxX: 0 });
        render(activeRef.current);
      };

      // start a little into the deck so both sides are populated
      activeRef.current = Math.min(2, n - 1);
      setActive(activeRef.current);

      [drag.current] = Draggable.create(proxy.current, {
        type: 'x',
        trigger: stage.current,
        inertia: true,
        edgeResistance: 0.75,
        minimumMovement: 6,
        allowNativeTouchScrolling: true,
        dragClickables: false,
        bounds: { minX: -(n - 1) * geo.current.step, maxX: 0 },
        // fast flicks travel further: inertia picks the end, we snap it to a card
        snap: (x: number) => Math.round(x / geo.current.step) * geo.current.step,
        onPress() {
          gsap.killTweensOf(proxy.current);
          document.body.style.userSelect = 'none'; // no stray text selection while dragging
        },
        onDragStart() {
          dragging.current = true;
        },
        onDrag() {
          render(-this.x / geo.current.step);
        },
        onThrowUpdate() {
          render(-this.x / geo.current.step);
        },
        onRelease() {
          // let the click handler see the drag flag first
          requestAnimationFrame(() => (dragging.current = false));
          document.body.style.userSelect = '';
        },
        onClick(e: PointerEvent) {
          const target = e.target as HTMLElement;
          if (target.closest('[data-add]')) return;
          const card = target.closest<HTMLElement>('[data-silk-idx]');
          if (!card) return;
          const idx = Number(card.dataset.silkIdx);
          if (idx === activeRef.current) router.push(`/saree/${products[idx].slug}`);
          else goTo(idx);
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

  return (
    <section id="pick-a-silk" aria-labelledby="pas-title" className="relative overflow-clip py-20 sm:py-28">
      <div className="container-x flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading id="pas-title" lead="Pick a" accent="Silk" />
        <p className="flex max-w-[300px] items-start gap-2 text-sm leading-snug text-muted sm:text-right">
          <Hand className="mt-0.5 h-4 w-4 shrink-0 text-crimson sm:order-2" aria-hidden />
          <span>Tilt a card, press it, flick the silk. Hit + to drop a saree into your bag.</span>
        </p>
      </div>

      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="Sarees"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') goTo(active - 1);
          if (e.key === 'ArrowRight') goTo(active + 1);
          if (e.key === 'Enter' && products[active]) router.push(`/saree/${products[active].slug}`);
        }}
        className="relative mt-10 h-[clamp(470px,62vw,560px)] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:mt-14 lg:h-[600px]"
        style={{ perspective: '1200px', perspectiveOrigin: '50% 40%' }}
      >
        <div className="absolute inset-0 [transform-style:preserve-3d]">
          {isError && <p className="absolute inset-0 grid place-items-center text-muted">The silks are resting. Is the API running?</p>}
          {products.map((p, i) => (
            <div
              key={p.id}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className="absolute left-1/2 top-1/2 h-[450px] w-[300px] will-change-transform"
              aria-hidden={i !== active}
            >
              <SilkCard product={p} index={i} active={i === active} dragging={dragging} />
            </div>
          ))}
        </div>
        {/* floor reflection */}
        <div className="pointer-events-none absolute inset-x-[15%] bottom-0 h-10 rounded-[50%] bg-black/10 blur-2xl" />
      </div>

      <div className="container-x mt-8 flex items-center justify-center gap-3">
        <div className="flex gap-1.5" role="tablist" aria-label="Choose a silk">
          {products.map((p, i) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={i === active}
              aria-label={p.name}
              onClick={() => goTo(i)}
              className={cn('h-1.5 rounded-full transition-all duration-500 ease-silk', i === active ? 'w-8' : 'w-1.5 bg-ink/20 hover:bg-ink/40')}
              style={i === active ? { backgroundColor: p.cardColor ?? '#c8102e' } : undefined}
            />
          ))}
        </div>
        <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
          <MousePointerClick className="h-3.5 w-3.5" aria-hidden /> click the centre card to open
        </span>
      </div>
    </section>
  );
}
