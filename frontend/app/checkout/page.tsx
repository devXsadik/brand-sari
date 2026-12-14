'use client';

import { Suspense } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useMounted } from '@/hooks/useMounted';
import { useCart } from '@/store/cart';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { LinkButton } from '@/components/ui/Button';

export default function CheckoutPage() {
  const mounted = useMounted();
  const count = useCart((s) => s.lines.length);

  return (
    <div className="container-x pb-32 pt-28 sm:pt-32">
      <h1 className="font-heading text-h2 font-semibold tracking-tight">
        Check<span className="text-accent-grad">out.</span>
      </h1>
      <div className="mt-8">
        {!mounted ? (
          <div className="min-h-[60vh]" />
        ) : count === 0 ? (
          <div className="flex flex-col items-center rounded-card-lg border border-dashed border-ink/15 px-6 py-20 text-center">
            <ShoppingBag className="h-12 w-12 text-ink/20" aria-hidden />
            <p className="mt-4 font-heading text-xl font-semibold">Nothing to check out yet</p>
            <LinkButton href="/shop" arrow className="mt-6">
              Visit the store
            </LinkButton>
          </div>
        ) : (
          <Suspense>
            <CheckoutForm />
          </Suspense>
        )}
      </div>
    </div>
  );
}
