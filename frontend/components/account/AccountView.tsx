'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { LoaderCircle, LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { mutations } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import { forgetSession } from '@/components/providers/SessionSync';
import { AuthForms } from './AuthForms';
import { AddressesSection, OrdersSection, ProfileSection } from './AccountSections';
import { WishGrid } from './WishGrid';

const TABS = [
  { id: 'orders', label: 'Orders' },
  { id: 'addresses', label: 'Addresses' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'profile', label: 'Profile' },
] as const;
type Tab = (typeof TABS)[number]['id'];

/** Only same-site paths, never protocol-relative (//evil.com). */
const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') ? v : null);

export function AccountView() {
  const { user, status } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'orders') as Tab;
  const next = safeNext(params.get('next'));

  useEffect(() => {
    if (status === 'authed' && next) router.replace(next);
  }, [status, next, router]);

  if (status === 'loading' || (status === 'authed' && next)) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-crimson" aria-label="Loading" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
        <div className="hidden lg:block">
          <p className="font-accent text-xl italic text-crimson">Welcome to the atelier</p>
          <h1 className="mt-2 font-heading text-h1 font-semibold leading-[0.95] tracking-tight">
            Your silks, <span className="text-accent-grad">remembered.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted">Track orders, keep addresses for one-tap checkout, and carry your bag and wishlist across every device.</p>
        </div>
        <div>
          <h1 className="mb-8 text-center font-heading text-3xl font-semibold lg:hidden">Your account</h1>
          <AuthForms onDone={() => !next && toast({ title: 'Welcome back to RESHAM' })} />
        </div>
      </div>
    );
  }

  const signOut = async () => {
    await mutations.logout().catch(() => undefined);
    forgetSession();
    qc.removeQueries({ queryKey: ['account'] });
    toast({ title: 'Signed out', body: 'Your bag stays saved in your account.' });
    router.push('/');
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-accent text-lg italic text-crimson">Your account</p>
          <h1 className="mt-1 font-heading text-h2 font-semibold tracking-tight">
            Hello, <span className="text-accent-grad">{user.name.split(' ')[0]}.</span>
          </h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
        </div>
        <button type="button" onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold transition hover:border-crimson hover:text-crimson">
          <LogOut className="h-4 w-4" aria-hidden /> Sign out
        </button>
      </div>

      <div role="tablist" aria-label="Account sections" className="no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-ink/10">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => router.replace(`${pathname}?tab=${t.id}`, { scroll: false })}
            className={cn('relative shrink-0 px-4 py-3 font-heading text-sm font-semibold transition-colors', tab === t.id ? 'text-ink' : 'text-muted hover:text-ink')}
          >
            {t.label}
            {tab === t.id && <motion.span layoutId="acct-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-crimson" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-8">
        {tab === 'orders' && <OrdersSection />}
        {tab === 'addresses' && <AddressesSection user={user} />}
        {tab === 'wishlist' && <WishGrid />}
        {tab === 'profile' && <ProfileSection user={user} />}
      </div>
    </div>
  );
}
