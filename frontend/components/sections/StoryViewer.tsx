'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Pause, ShoppingBag, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Story } from '@/types';
import { useStories } from '@/lib/queries';
import { useStory } from '@/store/story';
import { useCart } from '@/store/cart';
import { toast } from '@/store/toast';
import { lockScroll } from '@/lib/lenis';
import { flyToBag } from '@/lib/fly-to-bag';
import { formatBDT } from '@/lib/utils';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { Media } from '@/components/ui/Media';

const IMAGE_DURATION = 6000;
const HOLD_MS = 180;
const CARD_W = 'min(420px, 92vw, calc((100svh - 150px) * 9 / 16))';

/** Instagram-style full-screen story viewer. Mounted once on the home page. */
export function StoryViewer() {
  const { data: stories = [] } = useStories();
  const open = useStory((s) => s.open);
  return <AnimatePresence>{open && stories.length > 0 && <Viewer key="viewer" stories={stories} />}</AnimatePresence>;
}

function Viewer({ stories }: { stories: Story[] }) {
  const { index, setIndex, close } = useStory();
  const i = Math.min(index, stories.length - 1);
  const story = stories[i];
  const prev = stories[i - 1];
  const next = stories[i + 1];

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef(0);
  const press = useRef<{ x: number; y: number; timer: number; held: boolean } | null>(null);

  const add = useCart((s) => s.add);

  const go = useCallback(
    (d: number) => {
      const n = i + d;
      if (n < 0) {
        progress.current = 0; // restart the first story
        return;
      }
      if (n >= stories.length) return close();
      setIndex(n);
    },
    [i, stories.length, setIndex, close],
  );

  // ---------------------------------------------------------- lifecycle
  useEffect(() => {
    const release = lockScroll();
    closeBtn.current?.focus();
    return release;
  }, []);
  useFocusTrap(dialog, true);

  useEffect(() => {
    progress.current = 0;
  }, [i]);

  // progress loop: 6s per image, real duration for video
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = t - last;
      last = t;
      const v = video.current;
      if (story.mediaType === 'VIDEO' && v && v.duration) progress.current = v.currentTime / v.duration;
      else if (!paused && !document.hidden) progress.current += dt / IMAGE_DURATION;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, progress.current)})`;
      if (progress.current >= 1) return go(1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, go, story.mediaType]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (paused) v.pause();
    else void v.play().catch(() => {});
  }, [paused, i]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ' && (e.target as HTMLElement).tagName !== 'BUTTON') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, close]);

  // ---------------------------------------------------------- tap / hold
  const onDown = (e: RPointerEvent) => {
    const timer = window.setTimeout(() => {
      if (press.current) press.current.held = true;
      setPaused(true);
    }, HOLD_MS);
    press.current = { x: e.clientX, y: e.clientY, timer, held: false };
  };
  const onUp = (e: RPointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.held) return setPaused(false);
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) return; // was a swipe
    const r = card.current!.getBoundingClientRect();
    go(e.clientX - r.left < r.width * 0.35 ? -1 : 1);
  };
  const onCancel = () => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.held) setPaused(false);
  };

  const product = story.product;
  const addToBag = () => {
    if (!product) return;
    add(product);
    flyToBag(card.current, product.images[0] ?? story.mediaUrl);
    toast({ title: `${product.name} added`, body: formatBDT(product.price), image: product.images[0] });
  };
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

  return (
    <motion.div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`Story ${i + 1} of ${stories.length}: ${story.title}`}
      className="fixed inset-0 z-[110] flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      data-lenis-prevent
    >
      {/* backdrop: blurred current story */}
      <div className="absolute inset-0 bg-[#0c0709]" onClick={close} />
      <AnimatePresence initial={false}>
        <motion.div key={story.id} className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
          <Media src={story.posterUrl ?? story.mediaUrl} alt="" fill sizes="100vw" className="scale-125 object-cover blur-3xl" />
        </motion.div>
      </AnimatePresence>

      <div className="relative flex w-full items-center justify-center gap-6 lg:gap-12" style={{ perspective: '1400px' }}>
        <SideCard story={prev} side="left" onClick={() => go(-1)} />

        <motion.div
          ref={card}
          className="relative aspect-[9/16] shrink-0 touch-none overflow-hidden rounded-[28px] bg-black shadow-[0_50px_120px_-30px_rgba(0,0,0,.9)] ring-1 ring-white/10"
          style={{ width: CARD_W }}
          initial={{ scale: 0.92, y: 30 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.92, y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 0.7 }}
          onDragStart={() => setPaused(true)}
          onDragEnd={(_, info) => {
            if (info.offset.y > 120 || info.velocity.y > 700) close();
            else setPaused(false);
          }}
        >
          {/* media */}
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div key={story.id} className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
              {story.mediaType === 'VIDEO' ? (
                <video
                  ref={video}
                  src={story.mediaUrl}
                  poster={story.posterUrl ?? undefined}
                  autoPlay
                  muted={muted}
                  playsInline
                  className="h-full w-full object-cover"
                  onEnded={() => go(1)}
                />
              ) : (
                <Media src={story.mediaUrl} alt={`${story.title}, ${story.subtitle ?? ''}`} fill priority sizes="420px" className="object-cover" />
              )}
            </motion.div>
          </AnimatePresence>

          {/* tap / hold layer */}
          <div className="absolute inset-0 z-10" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel} onPointerLeave={onCancel} />

          {/* header */}
          <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/55 to-transparent px-3 pb-8 pt-3" onPointerDown={stop}>
            <div className="flex gap-1" aria-hidden>
              {stories.map((s, k) => (
                <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <span
                    ref={k === i ? bar : undefined}
                    className="block h-full origin-left rounded-full bg-white"
                    style={{ transform: `scaleX(${k < i ? 1 : 0})` }}
                  />
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-grad ring-2 ring-gold/70">
                <Crown className="h-4 w-4 text-gold" />
              </span>
              <p className="min-w-0 flex-1 truncate text-[13px] text-white">
                <span className="font-semibold">resham</span>
                <span className="text-white/70"> · {story.subtitle}</span>
              </p>
              {paused && <Pause className="h-4 w-4 text-white/80" aria-label="Paused" />}
              {story.mediaType === 'VIDEO' && (
                <button onClick={() => setMuted((m) => !m)} className="grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/15" aria-label={muted ? 'Unmute' : 'Mute'}>
                  {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
                </button>
              )}
              <button ref={closeBtn} onClick={close} className="grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/15" aria-label="Close stories">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* footer */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pb-5 pt-20 text-white" onPointerDown={stop}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={story.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
                {story.fabricLabel && <p className="font-heading text-[10px] font-bold tracking-[0.24em] text-gold">{story.fabricLabel}</p>}
                <h3 className="mt-1 font-heading text-[28px] font-semibold leading-tight">{story.title}</h3>
                {story.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-white/75">{story.description}</p>}
                {product && (
                  <div className="mt-4 flex items-center gap-3">
                    <span className="font-heading text-lg font-semibold tabular-nums">{formatBDT(product.price)}</span>
                    <span
                      className="h-4 w-4 rounded-full ring-2 ring-white/70"
                      style={{ backgroundColor: product.cardColor ?? '#c8102e' }}
                      title={product.colors.join(' / ')}
                      aria-label={`Colour: ${product.colors.join(' and ')}`}
                    />
                    <button
                      onClick={addToBag}
                      className="ml-auto flex h-11 items-center gap-2 rounded-full bg-crimson px-5 font-heading text-sm font-semibold text-white shadow-[0_12px_26px_-10px_rgb(200_16_46/0.9)] transition active:scale-95"
                    >
                      <ShoppingBag className="h-4 w-4" /> Add to bag
                    </button>
                  </div>
                )}
                <Link
                  href={product?.category ? `/shop?category=${product.category.slug}` : '/shop'}
                  onClick={close}
                  className="mt-3 inline-block font-accent text-sm italic text-white/80 underline-offset-4 hover:text-gold hover:underline"
                >
                  More drapes →
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        <SideCard story={next} side="right" onClick={() => go(1)} />
      </div>

      <p className="relative mt-5 text-center text-xs tracking-wide text-white/55">Tap sides to skip · hold to pause · swipe down to close</p>
    </motion.div>
  );
}

function SideCard({ story, side, onClick }: { story?: Story; side: 'left' | 'right'; onClick: () => void }) {
  const w = `calc(${CARD_W} * 0.62)`;
  if (!story) return <div className="hidden shrink-0 md:block" style={{ width: w }} aria-hidden />;
  return (
    <button
      onClick={onClick}
      aria-label={`${side === 'left' ? 'Previous' : 'Next'} story: ${story.title}`}
      className="group hidden shrink-0 flex-col items-center gap-3 md:flex"
      style={{ width: w }}
    >
      <motion.span
        key={story.id}
        className="relative block aspect-[9/16] w-full overflow-hidden rounded-[22px] ring-1 ring-white/10"
        initial={{ opacity: 0, x: side === 'left' ? 40 : -40 }}
        animate={{ opacity: 0.5, x: 0 }}
        whileHover={{ opacity: 0.85, scale: 1.03 }}
        style={{ rotateY: side === 'left' ? 24 : -24, transformPerspective: 1000 }}
      >
        <Media src={story.posterUrl ?? story.mediaUrl} alt="" fill sizes="260px" className="object-cover" />
        <span className="absolute inset-0 bg-black/30" />
      </motion.span>
      <span className="font-heading text-sm font-semibold text-white/70 group-hover:text-white">{story.title}</span>
    </button>
  );
}
