'use client';

import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, ShoppingBag, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/types';
import { gsap, useGSAP } from '@/lib/gsap';
import { useWeaveOffer, useWeaveSilks } from '@/lib/queries';
import { EMPTY_SILK } from '@/lib/constants';
import { flyToBag } from '@/lib/fly-to-bag';
import { cn, formatBDT } from '@/lib/utils';
import { useCart } from '@/store/cart';
import { toast } from '@/store/toast';
import { useInView } from '@/hooks/useInView';
import { useIsDesktop, useReducedMotion } from '@/hooks/useMediaQuery';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SwatchPicker, ROMAN } from './SwatchPicker';
import type { PointerRef } from './FabricRibbon';

const WeaveCanvas = dynamic(() => import('./FabricRibbon'), { ssr: false });

export function TheWeave() {
  const { data: silks = [] } = useWeaveSilks();
  const { data: offer } = useWeaveOffer();
  const required = offer?.requiredCount ?? 3;
  // null = the offer is switched off in the admin; undefined = still loading
  const percent = offer === null || offer?.active === false ? 0 : (offer?.discountPercent ?? 10);

  const [slots, setSlots] = useState<(string | null)[]>([null, null, null]);
  const [cursor, setCursor] = useState(0); // which slot the next swatch replaces
  const seeded = useRef(false);

  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pointer: PointerRef = useRef({ x: 0, y: 0, inside: false });
  const near = useInView(stage, '600px 0px', true); // mount the canvas a little early, once
  const inView = useInView(stage, '0px');
  const sectionInView = useInView(section, '0px');
  const reduce = useReducedMotion();
  const [glReady, setGlReady] = useState(false);
  const isDesktop = useIsDesktop();
  const addMany = useCart((s) => s.addMany);

  // start with the first three silks woven together
  useEffect(() => {
    if (seeded.current || silks.length < required) return;
    seeded.current = true;
    setSlots(Array.from({ length: required }, (_, i) => silks[i].id));
  }, [silks, required]);

  const byId = useMemo(() => new Map(silks.map((p) => [p.id, p])), [silks]);
  const chosen = slots.map((id) => (id ? byId.get(id) ?? null : null));
  const filled = chosen.filter(Boolean) as Product[];
  const complete = filled.length === required;
  const original = filled.reduce((s, p) => s + p.price, 0);
  const saving = complete ? Math.round((original * percent) / 100) : 0;
  const total = original - saving;

  const nextEmpty = () => slots.findIndex((s) => s === null);

  const pick = (p: Product) => {
    const at = slots.indexOf(p.id);
    if (at >= 0) {
      // tapping a chosen swatch unpicks it
      setSlots((s) => s.map((id, i) => (i === at ? null : id)));
      setCursor(at);
      return;
    }
    const empty = nextEmpty();
    const target = empty >= 0 ? empty : cursor;
    setSlots((s) => s.map((id, i) => (i === target ? p.id : id)));
    setCursor((target + 1) % required);
  };

  const remove = (i: number) => {
    setSlots((s) => s.map((id, k) => (k === i ? null : id)));
    setCursor(i);
  };

  const addWeave = () => {
    if (!complete) return;
    addMany(filled, `weave:${filled.map((p) => p.id).join('-')}`);
    filled.forEach((p, i) => flyToBag(document.querySelector(`[data-swatch="${p.id}"]`), p.images[0] ?? '', i * 0.1));
    toast({
      title: 'The weave is in your bag',
      body: `${filled.map((p) => p.name).join(' · ')}${saving ? ` — ${percent}% off at checkout` : ''}`,
      image: filled[0].images[0],
    });
  };

  const urls = chosen.map((p) => p?.fabricTexture ?? EMPTY_SILK);

  // "Woven with heritage" band
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const st = { trigger: '[data-heritage]', start: 'top bottom', end: 'bottom top', scrub: 0.6 };
      gsap.fromTo('[data-heritage-a]', { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: st });
      gsap.fromTo('[data-heritage-b]', { xPercent: -28 }, { xPercent: 0, ease: 'none', scrollTrigger: st });
    },
    { scope: section },
  );

  return (
    <section ref={section} id="the-weave" aria-labelledby="weave-title" className="relative overflow-clip pt-20 sm:pt-28">
      <div className="container-x text-center">
        <p className="font-accent text-lg italic text-crimson">
          Any {required === 3 ? 'three' : required} silks, {percent ? `${percent}% off` : 'woven as one'}
        </p>
        <SectionHeading id="weave-title" lead="Three silks," accent="one weave." className="mt-2" />
      </div>

      {/* ribbons */}
      <div
        ref={stage}
        className="relative mt-6 h-[clamp(260px,46vh,540px)] w-full"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1), inside: true };
        }}
        onPointerLeave={() => (pointer.current = { ...pointer.current, inside: false })}
        aria-hidden
      >
        {/* static stand-in until WebGL mounts (and if it never does) */}
        <div className={cn('absolute inset-0 flex flex-col justify-center gap-3 transition-opacity duration-500 [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]', glReady && 'opacity-0')}>
          {urls.map((u, i) => (
            <div key={i} className="h-[18%] w-full -skew-y-2 bg-[length:56px] opacity-60 blur-[1px]" style={{ backgroundImage: `url("${u}")` }} />
          ))}
        </div>
        {near && <WeaveCanvas urls={urls} active={inView} reduce={reduce} mobile={!isDesktop} pointer={pointer} onReady={() => setGlReady(true)} />}
      </div>

      {/* controls */}
      <div className="container-x relative mt-6 grid gap-8 pb-24 lg:mt-2 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
        {/* I · II · III */}
        <ol className="order-2 space-y-2 lg:order-1" aria-label="Your three silks">
          {chosen.map((p, i) => (
            <li key={i}>
              <div
                className={cn(
                  'flex items-center gap-3 rounded-2xl border px-3 py-2 transition-colors',
                  cursor === i && !p ? 'border-gold/70 bg-gold/10' : 'border-ink/10 bg-white/60',
                )}
              >
                <button type="button" onClick={() => setCursor(i)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Silk ${ROMAN[i]}${p ? `: ${p.name}` : ': empty, choose a swatch'}`}>
                  <span className="w-7 font-accent text-lg italic text-crimson">{ROMAN[i]}</span>
                  <span
                    className={cn('h-9 w-9 shrink-0 rounded-full bg-[length:30px]', !p && 'border border-dashed border-ink/25')}
                    style={p ? { backgroundImage: `url("${p.fabricTexture}")` } : undefined}
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={p?.id ?? 'empty'} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="min-w-0">
                      <span className="block truncate font-heading text-sm font-semibold">{p ? p.name : 'Choose a silk'}</span>
                      <span className="block text-xs text-muted">{p ? `${p.fabric} · ${formatBDT(p.price)}` : 'tap a swatch below'}</span>
                    </motion.span>
                  </AnimatePresence>
                </button>
                {p ? (
                  <button type="button" onClick={() => remove(i)} className="grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-crimson/10 hover:text-crimson" aria-label={`Remove ${p.name}`}>
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <Plus className="mr-2 h-4 w-4 text-ink/30" aria-hidden />
                )}
              </div>
            </li>
          ))}
        </ol>

        {/* swatches */}
        <div className="order-1 text-center lg:order-2 lg:max-w-[460px]">
          <p className="font-accent text-2xl italic text-ink/80">Woven as one</p>
          <SwatchPicker products={silks} slots={slots} onPick={pick} className="-mx-5 mt-2 px-5 sm:mx-0" />
        </div>

        {/* price */}
        <div className="order-3 hidden text-right lg:block">
          <PriceBlock original={original} total={total} complete={complete} percent={percent} missing={required - filled.length} />
          <WeaveButton disabled={!complete} onClick={addWeave} className="mt-5" />
        </div>
      </div>

      {/* heritage band */}
      <div data-heritage className="relative mb-16 overflow-hidden bg-maroon-deep py-10 text-[#f6ecdc] sm:py-14" aria-hidden>
        <div data-heritage-a className="whitespace-nowrap font-serif text-[clamp(52px,9vw,160px)] font-medium uppercase leading-[0.95] tracking-[0.08em]">
          Woven with heritage <span className="text-gold">◆</span> Woven with heritage <span className="text-gold">◆</span>
        </div>
        <div data-heritage-b className="whitespace-nowrap font-serif text-[clamp(34px,5.4vw,92px)] italic leading-none text-gold/90">
          one saree at a time · one saree at a time · one saree at a time ·
        </div>
      </div>

      {/* mobile sticky price bar */}
      <AnimatePresence>
        {sectionInView && !isDesktop && (
          <motion.div
            initial={{ y: 120 }}
            animate={{ y: 0 }}
            exit={{ y: 120 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed inset-x-3 bottom-[calc(var(--marquee-h)+10px)] z-50 flex items-center gap-3 rounded-full bg-ink/90 p-2 pl-5 text-white shadow-lift backdrop-blur lg:hidden"
          >
            <div className="min-w-0 flex-1 leading-tight">
              {complete ? (
                <>
                  <s className="text-[11px] text-white/50">{formatBDT(original)}</s>
                  <p className="font-heading text-lg font-semibold tabular-nums">{formatBDT(total)}</p>
                </>
              ) : (
                <p className="text-sm text-white/80">Pick {required - filled.length} more</p>
              )}
            </div>
            <WeaveButton disabled={!complete} onClick={addWeave} compact />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function PriceBlock({ original, total, complete, percent, missing }: { original: number; total: number; complete: boolean; percent: number; missing: number }) {
  return (
    <div aria-live="polite">
      <p className="text-sm text-muted">{!percent ? (complete ? 'Your weave' : `Pick ${missing} more`) : complete ? `${percent}% off the weave` : `Pick ${missing} more to unlock ${percent}% off`}</p>
      <p className="mt-1 font-heading text-lg tabular-nums text-muted">
        <s className={cn(!complete && 'no-underline opacity-0')}>{formatBDT(original)}</s>
      </p>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p
          key={total}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          className="font-serif text-[clamp(44px,4.4vw,64px)] font-medium leading-none tabular-nums text-ink"
        >
          {formatBDT(total)}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function WeaveButton({ disabled, onClick, className, compact }: { disabled: boolean; onClick: () => void; className?: string; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full bg-gold font-heading font-semibold text-maroon-deep shadow-[0_16px_36px_-14px_rgba(233,185,73,.9)] transition hover:bg-[#f0c45c] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45',
        compact ? 'h-11 px-5 text-sm' : 'h-14 px-8 text-[15px]',
        className,
      )}
    >
      <ShoppingBag className="h-4 w-4" aria-hidden />
      {compact ? 'Add the weave' : 'Add the weave to bag'}
    </button>
  );
}
