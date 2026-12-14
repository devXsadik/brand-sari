'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, Menu, ShoppingBag, UserRound } from 'lucide-react';
import type { MouseEvent } from 'react';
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
import { LinkButton } from '@/components/ui/Button';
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

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-3 sm:top-4">
        <nav
          aria-label="Main"
          className="pointer-events-auto flex h-[60px] w-full max-w-[1000px] items-center gap-2 rounded-full bg-maroon-grad pl-3 pr-2 shadow-[0_24px_50px_-18px_rgb(58_6_14/0.65),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/10 sm:h-16 sm:pl-4"
        >
          <Logo />

          <ul className="relative mx-auto hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((l) => {
              const isActive = active === l.id;
              return (
                <li key={l.id} className="relative">
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-gold shadow-[0_6px_16px_-6px_rgb(233_185_73/0.9)]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <Link
                    href={l.id === 'home' ? '/' : `/#${l.id}`}
                    onClick={(e) => onLink(e, l.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={cn(
                      'relative z-10 block whitespace-nowrap rounded-full px-3 py-2 font-heading text-[13px] font-medium transition-colors duration-300',
                      isActive ? 'text-maroon-deep' : 'text-white/75 hover:text-white',
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <Link
              href="/account"
              aria-label={user ? `Your account, ${user.name}` : 'Sign in'}
              className="relative hidden h-10 w-10 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white sm:grid"
            >
              {mounted && user ? (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gold font-heading text-[11px] font-bold text-maroon-deep">
                  {user.name
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
              ) : (
                <UserRound className="h-[19px] w-[19px]" strokeWidth={1.8} />
              )}
            </Link>
            <button
              type="button"
              onClick={() => setWishOpen(true)}
              aria-label={`Wishlist, ${wished} items`}
              className="relative hidden h-10 w-10 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white sm:grid"
            >
              <Heart className="h-[19px] w-[19px]" strokeWidth={1.8} />
              <Badge count={wished} />
            </button>
            <button
              type="button"
              data-bag-icon
              onClick={() => setCartOpen(true)}
              aria-label={`Bag, ${count} items`}
              className="relative grid h-10 w-10 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.8} />
              <Badge count={count} />
            </button>
            <LinkButton href="/shop" size="sm" arrow className="ml-1 hidden xl:inline-flex">
              Visit the Store
            </LinkButton>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </nav>
      </header>
      <MobileMenu onNavigate={(id) => (onHome ? scrollToSection(id) : false)} />
    </>
  );
}
