import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountView } from '@/components/account/AccountView';

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } };

export default function AccountPage() {
  return (
    <div className="container-x pb-32 pt-28 sm:pt-32">
      <Suspense>
        <AccountView />
      </Suspense>
    </div>
  );
}
