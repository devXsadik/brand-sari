'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Storefront chrome (intro, announcement, navbar, footer) stays out of /admin. */
export function StoreOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname?.startsWith('/admin') ? null : <>{children}</>;
}
