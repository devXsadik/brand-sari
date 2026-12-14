'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { AlertTriangle, Check, CircleX, CreditCard, LoaderCircle, PackageCheck, Truck, Home, ClipboardCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiErrorMessage, apiStatus, fetchers, mutations } from '@/lib/api';
import { cn, formatBDT } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useOrderKeys } from '@/store/orders';
import { Button, LinkButton } from '@/components/ui/Button';
import { Media } from '@/components/ui/Media';
import type { Order, OrderStatus } from '@/types';

const STEPS: { status: OrderStatus; label: string; icon: typeof Check }[] = [
  { status: 'PENDING', label: 'Received', icon: ClipboardCheck },
  { status: 'CONFIRMED', label: 'Confirmed', icon: PackageCheck },
  { status: 'SHIPPED', label: 'On the way', icon: Truck },
  { status: 'DELIVERED', label: 'Delivered', icon: Home },
];

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });

function Banner({ tone, icon: Icon, title, children }: { tone: 'ok' | 'warn' | 'bad'; icon: typeof Check; title: string; children?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      role="status"
      className={cn(
        'flex gap-4 rounded-card-lg p-5 sm:p-6',
        tone === 'ok' && 'bg-[#1f7a4a]/10 text-[#155c37]',
        tone === 'warn' && 'bg-gold/20 text-maroon',
        tone === 'bad' && 'bg-crimson/10 text-crimson',
      )}
    >
      <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full text-white', tone === 'ok' ? 'bg-[#1f7a4a]' : tone === 'warn' ? 'bg-gold text-maroon-deep' : 'bg-crimson')}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div>
        <p className="font-heading text-lg font-semibold">{title}</p>
        {children && <div className="mt-1 text-sm opacity-90">{children}</div>}
      </div>
    </motion.div>
  );
}

export function OrderView({ id }: { id: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const authStatus = useAuth((s) => s.status);
  const keys = useOrderKeys((s) => s.keys);
  const remember = useOrderKeys((s) => s.remember);
  const urlKey = params.get('key');
  const key = urlKey ?? keys[id];
  const payment = params.get('payment');
  const placed = params.get('placed') === '1';
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(params.get('msg'));

  // keep the access key on this device, out of the address bar (and Referer headers)
  useEffect(() => {
    if (!urlKey) return;
    remember(id, urlKey);
    const rest = new URLSearchParams(params.toString());
    rest.delete('key');
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [urlKey, id, remember, params, pathname, router]);

  // a freshly placed order owns the pieces now
  useEffect(() => {
    if (placed || payment === 'success') useCart.getState().clear();
  }, [placed, payment]);

  const q = useQuery({
    queryKey: ['order', id, key ?? null],
    queryFn: () => fetchers.order(id, key),
    enabled: authStatus !== 'loading',
    retry: (n, err) => apiStatus(err) !== 404 && n < 2,
    // the gateway can redirect a moment before its IPN lands
    refetchInterval: (query) => {
      const o = query.state.data as Order | undefined;
      return payment === 'success' && o && o.paymentStatus !== 'PAID' && query.state.dataUpdateCount < 6 ? 2000 : false;
    },
  });
  const o = q.data;

  const pay = async () => {
    setPaying(true);
    setPayError(null);
    try {
      const { url } = await mutations.startPayment(id, key);
      window.location.assign(url);
    } catch (err) {
      setPaying(false);
      setPayError(apiErrorMessage(err));
    }
  };

  if (q.isLoading || authStatus === 'loading') {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-crimson" aria-label="Loading order" />
      </div>
    );
  }

  if (!o) {
    return (
      <div className="mx-auto max-w-lg rounded-card-lg bg-white p-10 text-center shadow-soft">
        <p className="font-heading text-2xl font-semibold">We could not open this order</p>
        <p className="mt-3 text-muted">
          {apiStatus(q.error) === 404
            ? 'Sign in with the account you ordered from, or use the link in your confirmation email.'
            : 'The atelier is not answering right now. Please try again.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <LinkButton href={`/account?next=${encodeURIComponent(pathname)}`}>Sign in</LinkButton>
          <Button variant="ghost" onClick={() => q.refetch()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const unpaidOnline = o.paymentMethod === 'SSLCOMMERZ' && o.paymentStatus !== 'PAID' && o.status !== 'CANCELLED';
  const stepIndex = STEPS.findIndex((s) => s.status === o.status);
  const first = o.customerName.split(' ')[0];

  return (
    <div className="space-y-8">
      {o.status === 'CANCELLED' ? (
        <Banner tone="bad" icon={CircleX} title="This order was cancelled">
          If you paid online, the refund reaches you within 7 working days.
        </Banner>
      ) : unpaidOnline ? (
        <Banner tone={payment === 'cancelled' ? 'warn' : 'bad'} icon={AlertTriangle} title={payment === 'cancelled' ? 'Payment cancelled' : payment === 'success' ? 'Confirming your payment…' : 'Payment not completed'}>
          <p>{payment === 'success' ? 'This usually takes a few seconds.' : 'Your order is saved. Complete the payment to send it to the atelier.'}</p>
          {payError && <p className="mt-2 font-medium">{payError}</p>}
          {payment !== 'success' && (
            <Button className="mt-4" onClick={pay} disabled={paying} icon={paying ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}>
              {paying ? 'Opening payment…' : `Pay ${formatBDT(o.total)} now`}
            </Button>
          )}
        </Banner>
      ) : placed || payment === 'success' ? (
        <Banner tone="ok" icon={Check} title={`Thank you, ${first}. Your order is in.`}>
          {o.paymentMethod === 'COD'
            ? `We will call ${o.phone} to confirm before it leaves the atelier. Please keep ${formatBDT(o.total)} ready for the courier.`
            : 'Payment received. We will call to confirm delivery.'}
          {o.email && ` A receipt is on its way to ${o.email}.`}
        </Banner>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-card-lg bg-white p-6 shadow-soft sm:p-8" aria-labelledby="ord-status">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="ord-status" className="font-heading text-lg font-semibold">
                Order <span className="font-mono tracking-wider">{o.orderNo}</span>
              </h2>
              <p className="text-sm text-muted">{dateFmt.format(new Date(o.createdAt))}</p>
            </div>
            {o.status !== 'CANCELLED' && (
              <ol className="mt-8 grid grid-cols-4 gap-2">
                {STEPS.map((s, n) => {
                  const done = n <= stepIndex;
                  return (
                    <li key={s.status} className="relative flex flex-col items-center text-center">
                      {n > 0 && <span className={cn('absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2', n <= stepIndex ? 'bg-crimson' : 'bg-ink/10')} aria-hidden />}
                      <span className={cn('relative grid h-10 w-10 place-items-center rounded-full transition', done ? 'bg-crimson text-white' : 'bg-ink/5 text-ink/40', n === stepIndex && 'ring-4 ring-crimson/20')}>
                        <s.icon className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                      <span className={cn('mt-2 text-xs font-semibold sm:text-sm', done ? 'text-ink' : 'text-muted')}>{s.label}</span>
                      <span className="sr-only">{done ? '(done)' : '(upcoming)'}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="rounded-card-lg bg-white p-6 shadow-soft sm:p-8" aria-labelledby="ord-items">
            <h2 id="ord-items" className="font-heading text-lg font-semibold">
              {o.items.length} {o.items.length === 1 ? 'piece' : 'pieces'}
            </h2>
            <ul className="mt-5 divide-y divide-ink/10">
              {o.items.map((it) => (
                <li key={`${it.productId}|${it.bundleId}`} className="flex items-center gap-4 py-4">
                  <Link href={`/saree/${it.slug}`} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#efe9e2]">
                    {it.image && <Media src={it.image} alt={it.name} fill sizes="64px" className="object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/saree/${it.slug}`} className="block truncate font-heading font-semibold hover:underline">
                      {it.name}
                    </Link>
                    <p className="text-sm text-muted">
                      {formatBDT(it.unitPrice)} × {it.quantity}
                      {it.bundleId && <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-crimson">{it.bundleId.startsWith('weave') ? 'Weave' : 'Look'}</span>}
                    </p>
                  </div>
                  <span className="font-heading font-semibold tabular-nums">{formatBDT(it.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-card-lg bg-white p-6 shadow-soft">
            <dl className="space-y-2.5 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatBDT(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between text-crimson"><dt>Weave discount</dt><dd className="tabular-nums">−{formatBDT(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{formatBDT(o.deliveryFee)}</dd></div>
              <div className="flex items-baseline justify-between border-t border-dashed border-ink/15 pt-3"><dt className="font-heading font-semibold">Total</dt><dd className="font-heading text-2xl font-semibold tabular-nums">{formatBDT(o.total)}</dd></div>
            </dl>
            <p className="mt-4 text-sm">
              <span className="text-muted">Payment: </span>
              {o.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online (SSLCommerz)'} ·{' '}
              <span className={cn('font-semibold', o.paymentStatus === 'PAID' ? 'text-[#1f7a4a]' : o.paymentStatus === 'FAILED' ? 'text-crimson' : 'text-ink')}>
                {o.paymentStatus === 'PAID' ? 'Paid' : o.paymentStatus === 'FAILED' ? 'Failed' : o.paymentStatus === 'REFUNDED' ? 'Refunded' : o.paymentMethod === 'COD' ? 'Due on delivery' : 'Unpaid'}
              </span>
            </p>
          </div>
          <div className="rounded-card-lg bg-white p-6 text-[15px] shadow-soft">
            <h3 className="font-heading font-semibold">Delivering to</h3>
            <p className="mt-2">{o.customerName}</p>
            <p className="text-muted">{o.phone}</p>
            <p className="mt-1 text-muted">
              {o.address}
              {o.area ? `, ${o.area}` : ''}, {o.district}
            </p>
          </div>
          <p className="px-2 text-center text-xs text-muted">Questions? Call 01711-000000 with your order number.</p>
        </aside>
      </div>
    </div>
  );
}
