'use client';

import { AlertTriangle, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Quote } from '@/types';
import { formatBDT } from '@/lib/utils';
import { DELIVERY_FEE } from '@/lib/districts';

/** Totals block. Every number comes from the server quote. */
export function OrderSummary({
  quote,
  loading,
  children,
  showDeliveryEstimate,
}: {
  quote: Quote | undefined;
  loading?: boolean;
  children?: ReactNode;
  showDeliveryEstimate?: boolean;
}) {
  const row = (label: ReactNode, value: ReactNode, cls = '') => (
    <div className={`flex items-baseline justify-between gap-4 ${cls}`}>
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );

  return (
    <div className="rounded-card-lg bg-white p-6 shadow-soft">
      <h2 className="flex items-center justify-between font-heading text-lg font-semibold">
        Order summary
        {loading && <LoaderCircle className="h-4 w-4 animate-spin text-muted" aria-label="Updating totals" />}
      </h2>
      {!quote ? (
        <div className="mt-5 space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-ink/5" />
          ))}
        </div>
      ) : (
        <>
          <dl className="mt-5 space-y-2.5 text-[15px]" aria-live="polite">
            {row('Subtotal', formatBDT(quote.subtotal))}
            {quote.discount > 0 && row(<span className="text-crimson">Weave discount</span>, <span className="font-semibold text-crimson">−{formatBDT(quote.discount)}</span>)}
            {quote.deliveryFee !== null
              ? row('Delivery', formatBDT(quote.deliveryFee))
              : showDeliveryEstimate && row('Delivery', <span className="text-sm">{formatBDT(DELIVERY_FEE.inside)} Dhaka · {formatBDT(DELIVERY_FEE.outside)} elsewhere</span>)}
            <div className="my-3 border-t border-dashed border-ink/15" />
            {row(
              <span className="font-heading font-semibold text-ink">{quote.deliveryFee === null ? 'Total before delivery' : 'Total'}</span>,
              <span className="font-heading text-2xl font-semibold text-ink">{formatBDT(quote.total)}</span>,
            )}
          </dl>
          {quote.bundles
            .filter((b) => b.kind === 'weave' && !b.valid && b.note)
            .map((b) => (
              <p key={b.bundleId} className="mt-4 flex gap-2 rounded-2xl bg-gold/15 p-3 text-sm text-maroon">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {b.note} — the weave discount does not apply.
              </p>
            ))}
        </>
      )}
      {children}
    </div>
  );
}
