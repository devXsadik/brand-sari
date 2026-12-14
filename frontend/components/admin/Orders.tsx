'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { adminApi, dateTime, STATUS_FLOW } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';
import { cn, formatBDT } from '@/lib/utils';
import { toast } from '@/store/toast';
import type { OrderStatus } from '@/types';
import { AButton, AToggle, Empty, ErrorNote, Loading, PageHeader, Panel, StatusPill, Table, td } from './ui';

const select = 'h-10 rounded-[3px] border border-ink/15 bg-white px-3 text-sm';

export function OrderList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = {
    status: params.get('status') ?? undefined,
    payment: params.get('payment') ?? undefined,
    method: params.get('method') ?? undefined,
    q: params.get('q') ?? undefined,
    page: Number(params.get('page') ?? 1),
  };
  const [q, setQ] = useState(filters.q ?? '');
  const setParam = (k: string, v: string | undefined) => {
    const next = new URLSearchParams(params.toString());
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    router.replace(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false });
  };
  // debounce the search box into the URL
  useEffect(() => {
    const t = setTimeout(() => q !== (filters.q ?? '') && setParam('q', q.trim() || undefined), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ['admin', 'orders', filters],
    queryFn: () => adminApi.orders({ ...filters, limit: 20 }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Orders" sub={data ? `${data.meta.total} orders${isFetching ? ' · updating…' : ''}` : undefined} />
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative">
          <span className="sr-only">Search orders</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no, name, phone, email" className="h-10 w-72 rounded-[3px] border border-ink/15 bg-white pl-9 pr-3 text-sm" />
        </label>
        <select aria-label="Status" className={select} value={filters.status ?? ''} onChange={(e) => setParam('status', e.target.value || undefined)}>
          <option value="">All statuses</option>
          {STATUS_FLOW.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <select aria-label="Payment" className={select} value={filters.payment ?? ''} onChange={(e) => setParam('payment', e.target.value || undefined)}>
          <option value="">Any payment</option>
          <option value="PAID">Paid</option>
          <option value="UNPAID">Unpaid</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
        <select aria-label="Method" className={select} value={filters.method ?? ''} onChange={(e) => setParam('method', e.target.value || undefined)}>
          <option value="">Any method</option>
          <option value="COD">Cash on delivery</option>
          <option value="SSLCOMMERZ">Online</option>
        </select>
      </div>
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data &&
        (data.rows.length ? (
          <>
            <Table head={['Order', 'Placed', 'Customer', 'District', 'Total', 'Payment', 'Status']}>
              {data.rows.map((o) => (
                <tr key={o.id} className="cursor-pointer hover:bg-ink/[0.02]" onClick={() => router.push(`/admin/orders/${o.id}`)}>
                  <td className={td}>
                    <Link href={`/admin/orders/${o.id}`} onClick={(e) => e.stopPropagation()} className="font-mono text-[13px] font-medium text-ink hover:underline">
                      {o.orderNo}
                    </Link>
                    <p className="text-xs text-muted">{o.pieces} {o.pieces === 1 ? 'piece' : 'pieces'}</p>
                  </td>
                  <td className={cn(td, 'whitespace-nowrap text-muted')}>{dateTime.format(new Date(o.createdAt))}</td>
                  <td className={td}>
                    {o.customerName}
                    <p className="text-xs text-muted">{o.phone}</p>
                  </td>
                  <td className={td}>{o.district}</td>
                  <td className={cn(td, 'tabular-nums')}>{formatBDT(o.total)}</td>
                  <td className={td}>
                    <StatusPill value={o.paymentStatus} />
                    <p className="mt-0.5 text-xs text-muted">{o.paymentMethod === 'COD' ? 'Cash' : 'Online'}</p>
                  </td>
                  <td className={td}>
                    <StatusPill value={o.status} />
                  </td>
                </tr>
              ))}
            </Table>
            {data.meta.pages > 1 && (
              <nav aria-label="Pages" className="mt-4 flex items-center justify-end gap-2 text-sm">
                <AButton variant="ghost" disabled={filters.page <= 1} onClick={() => setParam('page', String(filters.page - 1))}>
                  Previous
                </AButton>
                <span className="px-2 text-muted">
                  Page {data.meta.page} of {data.meta.pages}
                </span>
                <AButton variant="ghost" disabled={filters.page >= data.meta.pages} onClick={() => setParam('page', String(filters.page + 1))}>
                  Next
                </AButton>
              </nav>
            )}
          </>
        ) : (
          <Empty>No orders match these filters.</Empty>
        ))}
    </>
  );
}

const NEXT_HINT: Record<OrderStatus, string> = {
  PENDING: 'Waiting for your call to confirm.',
  CONFIRMED: 'Confirmed with the customer. Stock is reserved.',
  SHIPPED: 'Handed to the courier.',
  DELIVERED: 'Delivered. Cash orders are marked paid.',
  CANCELLED: 'Cancelled. Any reserved stock went back on the shelf.',
};

export function OrderDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const { data: o, isLoading, error } = useQuery({ queryKey: ['admin', 'order', id], queryFn: () => adminApi.order(id) });
  const [notify, setNotify] = useState(true);
  const setStatus = useMutation({
    mutationFn: (status: OrderStatus) => adminApi.setStatus(id, status, notify),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast({ title: `Order ${updated.status.toLowerCase()}`, body: notify && updated.email ? `We emailed ${updated.email}.` : 'No email sent.' });
    },
    onError: (e) => toast({ title: 'Could not update', body: apiErrorMessage(e) }),
  });

  if (isLoading) return <Loading />;
  if (error || !o) return <ErrorNote>{apiErrorMessage(error, 'Order not found')}</ErrorNote>;

  return (
    <>
      <PageHeader
        title={o.orderNo}
        sub={`Placed ${dateTime.format(new Date(o.createdAt))} · updated ${dateTime.format(new Date(o.updatedAt))}`}
        actions={
          <Link href="/admin/orders" className="px-3 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink">
            All orders
          </Link>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Panel title="Status" actions={<StatusPill value={o.status} />}>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Set status">
              {STATUS_FLOW.map((s) => (
                <AButton
                  key={s}
                  variant={o.status === s ? 'primary' : s === 'CANCELLED' ? 'danger' : 'ghost'}
                  aria-pressed={o.status === s}
                  disabled={o.status === s}
                  busy={setStatus.isPending && setStatus.variables === s}
                  onClick={() => setStatus.mutate(s)}
                  className={cn(o.status === s && 'disabled:opacity-100')}
                >
                  {s.toLowerCase()}
                </AButton>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">{NEXT_HINT[o.status]}</p>
            <div className="mt-4 border-t border-ink/10 pt-4">
              <AToggle
                label="Email the customer about status changes"
                hint={o.email ? `Sends to ${o.email}` : 'No email on this order, so nothing will be sent.'}
                checked={notify}
                onChange={setNotify}
              />
            </div>
          </Panel>

          <Panel title={(() => { const n = o.items.reduce((s, l) => s + l.quantity, 0); return `${n} ${n === 1 ? "piece" : "pieces"}`; })()}>
            <ul className="divide-y divide-ink/[0.07]">
              {o.items.map((l, i) => (
                <li key={`${l.productId}-${l.bundleId}-${i}`} className="flex items-center gap-3 py-3">
                  <img src={l.image} alt="" className="h-14 w-12 rounded-[3px] bg-ink/5 object-contain" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/saree/${l.slug}`} className="text-sm font-medium text-ink hover:underline">
                      {l.name}
                    </Link>
                    <p className="text-xs text-muted">
                      {formatBDT(l.unitPrice)} × {l.quantity}
                      {l.bundleId && <span className="ml-2 uppercase tracking-[0.1em] text-maroon">{l.bundleId.startsWith('weave') ? 'weave' : 'look'}</span>}
                    </p>
                  </div>
                  <span className="tabular-nums text-sm">{formatBDT(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatBDT(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between text-maroon"><dt>Weave discount</dt><dd className="tabular-nums">−{formatBDT(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{formatBDT(o.deliveryFee)}</dd></div>
              <div className="flex justify-between pt-1 font-serif text-[22px] font-medium"><dt>Total</dt><dd className="tabular-nums">{formatBDT(o.total)}</dd></div>
            </dl>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <p className="font-medium text-ink">{o.customerName}</p>
            <p className="mt-1 text-sm">
              <a href={`tel:${o.phone}`} className="text-maroon hover:underline">{o.phone}</a>
            </p>
            {o.email && <p className="text-sm text-muted">{o.email}</p>}
            <p className="mt-3 text-sm leading-relaxed">
              {o.address}
              {o.area && `, ${o.area}`}, {o.district}
            </p>
            {o.notes && <p className="mt-3 rounded-[3px] bg-ink/[0.04] px-3 py-2 text-sm">{o.notes}</p>}
            <p className="mt-3 text-xs text-muted">{o.user ? `Account: ${o.user.email}` : 'Guest checkout'}</p>
          </Panel>
          <Panel title="Payment" actions={<StatusPill value={o.paymentStatus} />}>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Method</dt><dd>{o.paymentMethod === 'COD' ? 'Cash on delivery' : 'SSLCommerz (online)'}</dd></div>
              {o.paidAt && <div className="flex justify-between gap-3"><dt className="text-muted">Paid</dt><dd>{dateTime.format(new Date(o.paidAt))}</dd></div>}
              {o.tranId && <div className="flex justify-between gap-3"><dt className="text-muted">Transaction</dt><dd className="break-all font-mono text-xs">{o.tranId}</dd></div>}
              {o.valId && <div className="flex justify-between gap-3"><dt className="text-muted">Validation</dt><dd className="break-all font-mono text-xs">{o.valId}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-muted">Stock taken</dt><dd>{o.stockDeducted ? 'Yes' : 'No'}</dd></div>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
