import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrderView } from '@/components/checkout/OrderView';

export const metadata: Metadata = { title: 'Your order', robots: { index: false, follow: false } };

export default function OrderPage({ params }: { params: { id: string } }) {
  return (
    <div className="container-x pb-32 pt-28 sm:pt-32">
      <h1 className="mb-8 font-heading text-h2 font-semibold tracking-tight">
        Your <span className="text-accent-grad">order.</span>
      </h1>
      <Suspense>
        <OrderView id={params.id} />
      </Suspense>
    </div>
  );
}
