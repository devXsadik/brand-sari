'use client';

import { gsap } from './gsap';

/** Visible bag icon (desktop or mobile navbar). */
function bagTarget(): HTMLElement | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-bag-icon]'));
  return els.find((el) => el.offsetParent !== null) ?? els[0] ?? null;
}

/**
 * Flies a thumbnail from `from` to the navbar bag in an arc, then bumps the bag.
 * Respects reduced motion (just bumps).
 */
export function flyToBag(from: Element | null, imageSrc: string, delay = 0) {
  const target = bagTarget();
  if (!target) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const bump = () =>
    gsap.fromTo(target, { scale: 1 }, { scale: 1.25, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' });

  if (reduce || !from) {
    bump();
    return;
  }

  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const size = Math.min(96, Math.max(48, a.width * 0.6));

  const img = document.createElement('img');
  img.src = imageSrc;
  img.alt = '';
  Object.assign(img.style, {
    position: 'fixed',
    left: `${a.left + a.width / 2 - size / 2}px`,
    top: `${a.top + a.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: 'cover',
    borderRadius: '18px',
    zIndex: '200',
    pointerEvents: 'none',
    boxShadow: '0 20px 40px -10px rgba(107,15,26,.45)',
    background: '#fff',
  });
  document.body.appendChild(img);

  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);

  const tl = gsap.timeline({ delay, onComplete: () => { img.remove(); bump(); } });
  tl.to(img, { x: dx, duration: 0.85, ease: 'power1.inOut' }, 0)
    .to(img, { y: dy, duration: 0.85, ease: 'back.in(1.6)' }, 0)
    .to(img, { scale: 0.18, rotate: 18, borderRadius: '50%', duration: 0.85, ease: 'power2.in' }, 0)
    .to(img, { opacity: 0.4, duration: 0.2 }, 0.65);
}
