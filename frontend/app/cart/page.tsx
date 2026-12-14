'use client';

import { ShoppingBag } from 'lucide-react';
import { useMounted } from '@/hooks/useMounted';
import { useQuote } from '@/hooks/useQuote';
import { useCart, cartCount } from '@/store/cart';
import { BagLines } from '@/components/checkout/BagLines';
import { OrderSummary } from '@/components/checkout/OrderSummary';
import { LinkButton } from '@/components/ui/Button';

export default function CartPage() {
  const mounted = useMounted();
  const lines = useCart((s) => s.lines);
  const quote = useQuote(lines, undefined, mounted);
  const blocked = !!quote.data && (quote.data.stockIssues.length > 0 || quote.data.unavailable.length > 0);

  if (!mounted) return <div className="min-h-[70vh]" />;

  return (
    <div className="container-x pb-32 pt-28 sm:pt-32">
      <h1 className="font-heading text-h2 font-semibold tracking-tight">
        Your <span className="text-accent-grad">bag.</span>
      </h1>
      {lines.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-card-lg border border-dashed border-ink/15 px-6 py-20 text-center">
          <ShoppingBag className="h-12 w-12 text-ink/20" aria-hidden />
          <p className="mt-4 font-heading text-xl font-semibold">Your bag is empty</p>
          <p className="mt-2 max-w-sm text-muted">Pick a silk, try a look, or weave three together for 10% off.</p>
          <LinkButton href="/shop" arrow className="mt-6">
            Visit the store
          </LinkButton>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-12">
          <div>
            <p className="mb-4 text-sm text-muted">{cartCount(lines)} pieces</p>
            <BagLines quote={quote.data} />
          </div>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <OrderSummary quote={quote.data} loading={quote.isFetching} showDeliveryEstimate>
              {quote.isError && <p className="mt-4 text-sm text-crimson">Could not reach the atelier to price your bag. Please refresh.</p>}
              <LinkButton href="/checkout" size="lg" arrow className={`mt-6 w-full ${blocked ? 'pointer-events-none opacity-50' : ''}`} aria-disabled={blocked}>
                Checkout
              </LinkButton>
              {blocked && <p className="mt-3 text-center text-xs text-crimson">Fix the highlighted pieces to continue.</p>}
              <p className="mt-4 text-center text-xs text-muted">Cash on delivery · bKash · Nagad · cards via SSLCommerz</p>
            </OrderSummary>
          </aside>
        </div>
      )}
    </div>
  );
}
