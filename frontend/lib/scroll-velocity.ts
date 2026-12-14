'use client';
import { lenisRef } from './lenis';

let last = 0;
let lastT = 0;
let v = 0;

/**
 * Page scroll velocity in px/frame (positive = scrolling down).
 * Uses Lenis when present, otherwise derives it from window.scrollY.
 */
export function scrollVelocity() {
  const l = lenisRef.current;
  if (l) return l.velocity;
  const now = performance.now();
  const y = window.scrollY;
  if (now - lastT > 0) v = ((y - last) / (now - lastT)) * 16.7;
  last = y;
  lastT = now;
  return v;
}
