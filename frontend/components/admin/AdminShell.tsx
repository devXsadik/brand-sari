'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Clapperboard,
  Gem,
  LayoutDashboard,
  Layers,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Package,
  Settings2,
  Shirt,
  ShoppingBag,
  Sparkles,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/store/auth';
import { useMounted } from '@/hooks/useMounted';
import { cn } from '@/lib/utils';
import { Loading } from './ui';

const NAV = [
  {
    group: 'Shop',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { href: '/admin/customers', label: 'Customers', icon: Users },
      { href: '/admin/bridal', label: 'Bridal requests', icon: Gem },
    ],
  },
  {
    group: 'Catalogue',
    items: [
      { href: '/admin/products', label: 'Products', icon: Package },
      { href: '/admin/categories', label: 'Categories', icon: Tags },
      { href: '/admin/looks', label: 'Looks', icon: Shirt },
    ],
  },
  {
    group: 'Home page',
    items: [
      { href: '/admin/stories', label: 'Stories', icon: Sparkles },
      { href: '/admin/muse', label: 'The Muse', icon: Clapperboard },
      { href: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
      { href: '/admin/marquee', label: 'Announcements', icon: Megaphone },
      { href: '/admin/settings', label: 'Weave & settings', icon: Settings2 },
    ],
  },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));
  return (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="block px-6 pb-6 pt-7">
        <span className="font-serif text-[22px] font-medium tracking-[0.3em] text-[#f6ecdc]">RESHAM</span>
        <span className="mt-1 block text-[10px] uppercase tracking-[0.3em] text-gold">Atelier admin</span>
      </Link>
      <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-2 text-[10px] uppercase tracking-[0.24em] text-[#f6ecdc]/40">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active(href) ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-[4px] px-3 py-2 text-[13.5px] transition',
                      active(href) ? 'bg-[#f6ecdc]/10 text-[#f6ecdc]' : 'text-[#f6ecdc]/65 hover:bg-[#f6ecdc]/5 hover:text-[#f6ecdc]',
                    )}
                  >
                    <Icon className={cn('h-4 w-4', active(href) && 'text-gold')} strokeWidth={1.6} />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Link href="/" className="flex items-center gap-2 border-t border-[#f6ecdc]/10 px-6 py-4 text-[12px] uppercase tracking-[0.16em] text-[#f6ecdc]/60 hover:text-[#f6ecdc]">
        View the store <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const user = useAuth((s) => s.user);
  const status = useAuth((s) => s.status);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  if (!mounted || status === 'loading') {
    return (
      <div className="container-x">
        <Loading />
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="grid min-h-svh place-items-center px-6">
        <div className="max-w-sm text-center">
          <Layers className="mx-auto h-8 w-8 text-gold" strokeWidth={1.4} />
          <h1 className="mt-4 font-serif text-[34px] font-medium text-ink">Atelier admin</h1>
          <p className="mt-2 text-sm text-muted">{user ? 'This account does not have admin access.' : 'Sign in with an admin account to continue.'}</p>
          <div className="mt-6 flex justify-center gap-3">
            {!user && (
              <Link href="/account?next=/admin" className="rounded-[3px] bg-maroon px-5 py-3 text-[11px] uppercase tracking-[0.18em] text-[#f8efe2]">
                Sign in
              </Link>
            )}
            <Link href="/" className="rounded-[3px] border border-ink/20 px-5 py-3 text-[11px] uppercase tracking-[0.18em] text-ink">
              Back to the store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-svh bg-maroon-deep lg:block">
        <Sidebar />
      </aside>

      {/* mobile top bar + drawer */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between bg-maroon-deep px-4 lg:hidden">
        <span className="font-serif text-lg tracking-[0.3em] text-[#f6ecdc]">RESHAM</span>
        <button type="button" onClick={() => setOpen(true)} aria-label="Open admin menu" className="grid h-10 w-10 place-items-center text-[#f6ecdc]">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[264px] bg-maroon-deep">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close admin menu" className="absolute right-3 top-5 grid h-9 w-9 place-items-center text-[#f6ecdc]">
              <X className="h-5 w-5" />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div id="admin-main" className="min-w-0 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </div>
    </div>
  );
}
