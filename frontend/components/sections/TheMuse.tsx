'use client';

import { motion } from 'framer-motion';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MuseMedia } from '@/types';
import { gsap } from '@/lib/gsap';
import { useMuse, useStories } from '@/lib/queries';
import { scrollVelocity } from '@/lib/scroll-velocity';
import { useStory } from '@/store/story';
import { useInView } from '@/hooks/useInView';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { Media } from '@/components/ui/Media';

export function TheMuse() {
  const { data: muse } = useMuse();
  const { data: stories = [] } = useStories();
  const openAt = useStory((s) => s.openAt);
  const section = useRef<HTMLElement>(null);
  const inView = useInView(section, '0px');

  const left = muse?.left ?? [];
  const right = muse?.right ?? [];
  const n = Math.max(1, stories.length);
  // photo k of a column opens a story; spread columns so they don't open the same ones
  const openFrom = (col: number) => (k: number) => openAt((k * 2 + col) % n);

  return (
    <section ref={section} id="the-muse" aria-labelledby="muse-title" className="relative overflow-clip py-20 sm:py-28">
      <div className="container-x text-center">
        <SectionHeading id="muse-title" overline="The Muse Film" lead="Feel the" accent="drape" className="[&_p]:mb-3" />
      </div>

      <div className="container-x mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 sm:mt-14 lg:h-[min(78vh,780px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)_minmax(0,1fr)] lg:gap-5">
        <PhotoStrip items={left} dir={1} axis="y" active={inView} onOpen={openFrom(0)} className="hidden lg:block" />
        <Film film={muse?.film ?? null} active={inView} onOpen={() => openAt(0)} />
        <PhotoStrip items={right} dir={-1} axis="y" active={inView} onOpen={openFrom(1)} className="hidden lg:block" />

        {/* mobile: the two columns become rows */}
        <div className="-mx-5 space-y-3 sm:-mx-8 lg:hidden">
          <PhotoStrip items={left} dir={1} axis="x" active={inView} onOpen={openFrom(0)} className="h-44" />
          <PhotoStrip items={right} dir={-1} axis="x" active={inView} onOpen={openFrom(1)} className="h-44" />
        </div>
      </div>

      <div className="container-x mt-10 flex flex-col items-center gap-4 text-center">
        <Button size="lg" arrow onClick={() => openAt(0)}>
          Purchase the Collection
        </Button>
        <p className="font-accent text-[15px] italic text-muted">Five drapes filmed the way they are made to be worn</p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ film
function Film({ film, active, onOpen }: { film: MuseMedia | null; active: boolean; onOpen: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const reduce = useReducedMotion();

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active && !reduce) void v.play().catch(() => {});
    else v.pause();
  }, [active, reduce]);

  return (
    <div className="group relative aspect-[4/5] overflow-hidden rounded-[6px] bg-maroon-deep shadow-lift sm:aspect-video lg:aspect-auto lg:h-full">
      {film?.type === 'VIDEO' ? (
        <video
          ref={video}
          src={film.url}
          poster={film.posterUrl ?? undefined}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
          aria-label={film.alt ?? 'RESHAM brand film'}
        />
      ) : film ? (
        // no film uploaded yet: a slow Ken Burns pass over the poster keeps the frame alive
        <motion.div
          className="absolute inset-0"
          animate={reduce || !active ? undefined : { scale: [1, 1.14], x: ['0%', '-3%'], y: ['0%', '2%'] }}
          transition={{ duration: 20, ease: 'linear', repeat: Infinity, repeatType: 'mirror' }}
        >
          <Media src={film.url} alt={film.alt ?? 'RESHAM film still'} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
        </motion.div>
      ) : (
        <div className="absolute inset-0 animate-pulse bg-maroon/40" />
      )}

      {/* grain + vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(0,0,0,.55))]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />

      <span className="absolute left-5 top-5 flex items-center gap-2 rounded-[3px] bg-black/30 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.24em] text-white backdrop-blur">
        <span className="h-px w-5 bg-gold" /> The Muse · five drapes
      </span>

      <button
        type="button"
        onClick={onOpen}
        aria-label="Watch the stories"
        className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/40 backdrop-blur-md transition-all duration-500 ease-silk hover:scale-110 hover:bg-white/25"
      >
        <Play className="ml-1 h-7 w-7 fill-current" />
      </button>

      {film?.type === 'VIDEO' && (
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          className="absolute bottom-5 right-5 grid h-11 w-11 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition hover:bg-black/55"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ infinite photo strip
const BASE_SPEED = 0.45; // px per frame

function PhotoStrip({
  items,
  dir,
  axis,
  active,
  onOpen,
  className,
}: {
  items: MuseMedia[];
  dir: 1 | -1; // y: 1 = moves up · x: 1 = moves left
  axis: 'x' | 'y';
  active: boolean;
  onOpen: (k: number) => void;
  className?: string;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const hover = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!active || reduce || !inner.current || !items.length) return;
    const el = inner.current;
    let pos = 0;
    let speed = BASE_SPEED;
    const tick = () => {
      // half the content = one full copy of the list (it's rendered twice)
      const half = (axis === 'y' ? el.scrollHeight : el.scrollWidth) / 2;
      if (!half) return;
      const target = (hover.current ? 0.12 : BASE_SPEED) + Math.min(14, Math.abs(scrollVelocity()) * 0.4);
      speed += (target - speed) * 0.08; // ease toward target so scroll bursts feel smooth
      pos = (pos + dir * speed) % half;
      const t = pos > 0 ? -pos : -(half + pos);
      el.style.transform = axis === 'y' ? `translate3d(0,${t}px,0)` : `translate3d(${t}px,0,0)`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [active, reduce, axis, dir, items.length]);

  const list = [...items, ...items];

  return (
    <div
      className={cn(
        'relative overflow-hidden',
        axis === 'y'
          ? 'h-full rounded-[28px] [mask-image:linear-gradient(180deg,transparent,#000_10%,#000_90%,transparent)]'
          : '[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]',
        className,
      )}
      onMouseEnter={() => (hover.current = true)}
      onMouseLeave={() => (hover.current = false)}
    >
      <div ref={inner} className={cn('flex will-change-transform', // trailing padding = gap, so exactly half the content is one copy (seamless wrap)
        axis === 'y' ? 'flex-col gap-4 pb-4' : 'h-full w-max gap-3 pr-3')}>
        {list.map((m, k) => (
          <button
            key={`${m.id}-${k}`}
            type="button"
            onClick={() => onOpen(k % items.length)}
            tabIndex={k >= items.length ? -1 : 0}
            aria-hidden={k >= items.length || undefined}
            aria-label={`Open story: ${m.alt ?? 'drape'}`}
            className={cn(
              'group relative shrink-0 overflow-hidden rounded-[6px] bg-maroon/20',
              axis === 'y' ? 'aspect-[3/4] w-full' : 'aspect-[3/4] h-full',
            )}
          >
            <Media src={m.url} alt={m.alt ?? ''} fill sizes="(min-width:1024px) 22vw, 40vw" className="object-cover saturate-[0.72] transition-[transform,filter] duration-700 ease-silk group-hover:scale-110 group-hover:saturate-100" />
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-[#2a140e]/20 mix-blend-multiply transition-opacity duration-700 group-hover:opacity-0" />
            <span className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/60 to-transparent p-3 text-left font-heading text-xs font-semibold text-white opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
              {m.alt}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
