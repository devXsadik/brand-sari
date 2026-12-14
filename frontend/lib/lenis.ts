'use client';
import type Lenis from 'lenis';

/** Module-level handle so drawers/intro can stop & start smooth scroll. */
export const lenisRef: { current: Lenis | null } = { current: null };

let locks = 0;

/** Reference-counted scroll lock: every lockScroll() must be paired with its returned release(). */
export function lockScroll() {
  locks++;
  apply();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    apply();
  };
}

function apply() {
  const locked = locks > 0;
  const l = lenisRef.current;
  if (l) (locked ? l.stop() : l.start());
  document.documentElement.style.overflow = locked ? 'hidden' : '';
}

/** Lenis is created after the intro may already hold a lock — re-apply. */
export const syncScrollLock = apply;
