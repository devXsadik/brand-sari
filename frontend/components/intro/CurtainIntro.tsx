'use client';

import dynamic from 'next/dynamic';
import { Crown } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/gsap';
import { lockScroll } from '@/lib/lenis';
import { useUi } from '@/store/ui';

const CurtainScene = dynamic(() => import('./CurtainScene'), { ssr: false });

import { INTRO_KEY } from '@/lib/constants';
type Mode = 'pending' | 'webgl' | 'css' | 'fade' | 'done';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function isWeakDevice() {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 3 || !!n.connection?.saveData;
}

/**
 * Theatrical first-visit intro: logo → velvet curtains part → hero.
 * WebGL cloth on capable devices, CSS halves on weak ones, plain fade for reduced motion.
 * The SSR markup is the closed CSS curtain, so the page never flashes before the intro.
 */
export function CurtainIntro() {
  const [mode, setMode] = useState<Mode>('pending');
  const setIntroDone = useUi((s) => s.setIntroDone);
  const root = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const open = useRef(0);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [glReady, setGlReady] = useState(false);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {}
    document.documentElement.dataset.intro = 'seen';
    setMode('done');
    setIntroDone(true);
  }, [setIntroDone]);

  // choose a mode once on the client
  useEffect(() => {
    let seen = false;
    try {
      seen = !!sessionStorage.getItem(INTRO_KEY);
    } catch {}
    if (seen) return finish();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setMode('fade');
    setMode(hasWebGL() && !isWeakDevice() ? 'webgl' : 'css');
  }, [finish]);

  // hold the page still while the curtain is down
  useEffect(() => {
    if (mode === 'done') return;
    return lockScroll();
  }, [mode]);

  // WebGL: wait for the canvas; fall back to CSS if it is slow to boot
  useEffect(() => {
    if (mode !== 'webgl' || glReady) return;
    const id = setTimeout(() => setMode('css'), 2500);
    return () => clearTimeout(id);
  }, [mode, glReady]);

  // timeline
  useEffect(() => {
    if (mode === 'pending' || mode === 'done') return;
    if (mode === 'webgl' && !glReady) return;
    const t = gsap.timeline({ onComplete: finish });
    tl.current = t;

    t.fromTo(logo.current, { autoAlpha: 0, y: 16, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' });

    if (mode === 'fade') {
      t.to(logo.current, { autoAlpha: 0, duration: 0.5 }, '+=0.5').to(root.current, { autoAlpha: 0, duration: 0.6 }, '<0.1');
      t.call(() => setIntroDone(true), undefined, '<');
      return () => void t.kill();
    }

    t.to(logo.current, { autoAlpha: 0, y: -10, scale: 1.04, duration: 0.6, ease: 'power2.in' }, '+=0.55');
    // let the hero start its entrance while the curtains part
    t.call(() => setIntroDone(true), undefined, '<0.5');

    if (mode === 'webgl') {
      // hide the SSR css halves once the canvas sits on top
      t.set([left.current, right.current], { autoAlpha: 0 }, '<');
      t.to(open, { current: 1, duration: 2.6, ease: 'power2.inOut' }, '<0.15');
    } else {
      t.to(left.current, { xPercent: -100, scaleX: 0.4, skewY: -1.5, duration: 2.3, ease: 'power3.inOut' }, '<0.1')
        .to(right.current, { xPercent: 100, scaleX: 0.4, skewY: 1.5, duration: 2.3, ease: 'power3.inOut' }, '<0.08');
    }
    t.to(root.current, { autoAlpha: 0, duration: 0.45, ease: 'power1.out' }, '-=0.5');

    return () => void t.kill();
  }, [mode, glReady, finish, setIntroDone]);

  const skip = () => {
    tl.current?.kill();
    gsap.to(root.current, { autoAlpha: 0, duration: 0.35, onComplete: finish });
  };

  if (mode === 'done') return null;

  return (
    <div ref={root} data-curtain-root className="fixed inset-0 z-[100] overflow-hidden bg-maroon-deep" aria-label="Opening">
      {/* SSR curtain (also the weak-device fallback) */}
      <div ref={left} className="css-curtain absolute inset-y-0 left-0 w-[52%] origin-left shadow-[20px_0_40px_rgba(0,0,0,.45)]" />
      <div ref={right} className="css-curtain absolute inset-y-0 right-0 w-[52%] origin-right shadow-[-20px_0_40px_rgba(0,0,0,.45)]" />

      {mode === 'webgl' && <CurtainScene open={open} onReady={() => setGlReady(true)} />}

      {/* pelmet */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#3a060e] via-[#5b0a16]/90 to-transparent" />

      <div ref={logo} className="invisible absolute inset-0 grid place-items-center">
        <div className="flex flex-col items-center text-center text-white">
          <span className="mb-5 grid h-16 w-16 place-items-center rounded-full bg-gold/10 ring-1 ring-gold/50">
            <Crown className="h-8 w-8 text-gold" strokeWidth={1.5} />
          </span>
          <p className="font-heading text-[clamp(44px,8vw,96px)] font-bold leading-none tracking-[0.22em] [text-shadow:0_8px_40px_rgba(0,0,0,.5)]">RESHAM</p>
          <p className="mt-4 font-accent text-lg italic text-gold/90">handwoven silks of Bengal</p>
        </div>
      </div>

      <button
        type="button"
        onClick={skip}
        className="absolute bottom-[calc(var(--marquee-h)+20px)] right-5 rounded-full border border-white/25 bg-black/20 px-5 py-2 font-heading text-xs font-semibold uppercase tracking-[0.2em] text-white/85 backdrop-blur transition hover:bg-black/40 sm:right-8"
      >
        Skip
      </button>
    </div>
  );
}
