'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, Menu, ShoppingBag, UserRound } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { NAV_LINKS, SECTION_IDS } from '@/lib/nav';
import { useActiveSection } from '@/hooks/useActiveSection';
import { useMounted } from '@/hooks/useMounted';
import { useCart, cartCount } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';
import { useUi } from '@/store/ui';
import { useAuth } from '@/store/auth';
import { lenisRef } from '@/lib/lenis';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: id === 'home' ? -200 : -24, duration: 1.4 });
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  history.replaceState(null, '', id === 'home' ? '/' : `/#${id}`);
  return true;
}

export function PillNavbar() {
  const pathname = usePathname();
  const onHome = pathname === '/';
  const activeSection = useActiveSection(SECTION_IDS);
  const active = onHome ? activeSection : null;
  const mounted = useMounted();
  const lines = useCart((s) => s.lines);
  const setCartOpen = useCart((s) => s.setOpen);
  const wishCount = useWishlist((s) => s.items.length);
  const setWishOpen = useWishlist((s) => s.setOpen);
  const user = useAuth((s) => s.user);
  const setMenuOpen = useUi((s) => s.setMenuOpen);

  const onLink = (e: MouseEvent, id: string) => {
    if (!onHome) return;
    if (scrollToSection(id)) e.preventDefault();
  };

  const count = mounted ? cartCount(lines) : 0;
  const wished = mounted ? wishCount : 0;

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const links = NAV_LINKS.filter((l) => l.id !== 'home');
  const left = links.slice(0, 3);
  const right = links.slice(3);

  const link = (l: (typeof links)[number]) => {
    const isActive = active === l.id;
    return (
      <li key={l.id} className="relative">
        <Link
          href={`/#${l.id}`}
          onClick={(e) => onLink(e, l.id)}
          aria-current={isActive ? 'true' : undefined}
          className={cn(
            'relative block whitespace-nowrap py-2 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors duration-300',
            isActive ? 'text-maroon' : 'text-ink/65 hover:text-ink',
          )}
        >
          {l.label}
          {isActive && (
            <motion.span
              layoutId="nav-rule"
              className="absolute inset-x-0 -bottom-0.5 h-px bg-maroon"
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            />
          )}
        </Link>
      </li>
    );
  };

  const icon = 'relative grid h-10 w-10 place-items-center rounded-full text-ink/75 transition hover:bg-ink/5 hover:text-ink';

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 z-[60] transition-[top,background-color,box-shadow,backdrop-filter] duration-500 ease-silk',
          scrolled
            ? 'top-0 bg-bg/85 shadow-[0_1px_0_rgb(33_25_23/0.08),0_18px_40px_-30px_rgb(33_25_23/0.35)] backdrop-blur-xl'
            : 'top-[var(--announce-h)] bg-transparent',
        )}
      >
        <nav aria-label="Main" className={cn('container-x grid grid-cols-[1fr_auto_1fr] items-center transition-[height] duration-500 ease-silk', scrolled ? 'h-[68px]' : 'h-[84px]')}>
          <div className="flex items-center">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className={cn(icon, '-ml-2 xl:hidden')}>
              <Menu className="h-5 w-5" strokeWidth={1.6} />
            </button>
            <ul className="hidden items-center gap-7 xl:flex">{left.map(link)}</ul>
          </div>

          <Logo tone="dark" tagline={!scrolled} />

          <div className="flex items-center justify-end gap-7">
            <ul className="hidden items-center gap-7 xl:flex">{right.map(link)}</ul>
            <div className="flex items-center gap-0.5 xl:border-l xl:border-ink/10 xl:pl-4">
              <Link href="/shop" className="mr-2 hidden whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.2em] text-ink/65 transition hover:text-ink sm:block xl:hidden">
                Shop
              </Link>
              <Link href="/account" aria-label={user ? `Your account, ${user.name}` : 'Sign in'} className={cn(icon, 'hidden sm:grid')}>
                {mounted && user ? (
                  <span className="grid h-7 w-7 place-items-center rounded-full border border-maroon/30 font-serif text-[13px] font-semibold text-maroon">
                    {user.name
                      .split(' ')
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </span>
                ) : (
                  <UserRound className="h-[19px] w-[19px]" strokeWidth={1.5} />
                )}
              </Link>
              <button type="button" onClick={() => setWishOpen(true)} aria-label={`Wishlist, ${wished} items`} className={cn(icon, 'hidden sm:grid')}>
                <Heart className="h-[19px] w-[19px]" strokeWidth={1.5} />
                <Badge count={wished} />
              </button>
              <button type="button" data-bag-icon onClick={() => setCartOpen(true)} aria-label={`Bag, ${count} items`} className={cn(icon, '-mr-2')}>
                <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.5} />
                <Badge count={count} />
              </button>
            </div>
          </div>
        </nav>
      </header>
      <MobileMenu onNavigate={(id) => (onHome ? scrollToSection(id) : false)} />
    </>
  );
}
