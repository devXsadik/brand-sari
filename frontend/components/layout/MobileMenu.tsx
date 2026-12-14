'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { NAV_LINKS } from '@/lib/nav';
import { useUi } from '@/store/ui';
import { lockScroll } from '@/lib/lenis';
import { Logo } from './Logo';

export function MobileMenu({ onNavigate }: { onNavigate: (id: string) => boolean }) {
  const open = useUi((s) => s.menuOpen);
  const setOpen = useUi((s) => s.setMenuOpen);

  useEffect(() => {
    if (!open) return;
    const release = lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[90] flex flex-col overflow-hidden bg-maroon-grad text-white lg:hidden"
          initial={{ clipPath: 'circle(0% at calc(100% - 40px) 44px)' }}
          animate={{ clipPath: 'circle(150% at calc(100% - 40px) 44px)' }}
          exit={{ clipPath: 'circle(0% at calc(100% - 40px) 44px)' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex h-[84px] items-center justify-between px-6">
            <Logo />
            <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full bg-white/10" aria-label="Close menu" autoFocus>
              <X className="h-5 w-5" />
            </button>
          </div>
          <motion.ul
            className="flex flex-1 flex-col justify-center gap-1 px-6"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}
          >
            {NAV_LINKS.map((l, i) => (
              <motion.li
                key={l.id}
                variants={{ hidden: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } } }}
                className="overflow-hidden"
              >
                <Link
                  href={l.id === 'home' ? '/' : `/#${l.id}`}
                  onClick={(e) => {
                    setOpen(false);
                    // wait for the menu to close before smooth scrolling
                    if (document.getElementById(l.id)) {
                      e.preventDefault();
                      setTimeout(() => onNavigate(l.id), 350);
                    }
                  }}
                  className="flex items-baseline gap-4 py-2 font-heading text-[clamp(34px,9vw,56px)] font-semibold leading-none tracking-tight"
                >
                  <span className="font-accent text-sm italic text-gold">0{i + 1}</span>
                  {l.label}
                </Link>
              </motion.li>
            ))}
          </motion.ul>
          <div className="flex flex-wrap gap-2 px-6 pb-6">
            {[
              ['Shop all', '/shop'],
              ['Wishlist', '/wishlist'],
              ['Account', '/account'],
            ].map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gold hover:text-maroon-deep">
                {label}
              </Link>
            ))}
          </div>
          <div className="px-6 pb-[calc(var(--marquee-h)+28px)] text-sm text-white/60">
            <p className="font-accent italic text-gold">Visit the store</p>
            <p>House 12, Road 7, Dhanmondi, Dhaka · 11am – 9pm</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
