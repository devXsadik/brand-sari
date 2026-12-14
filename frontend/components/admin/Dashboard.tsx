'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import { Empty, ErrorNote, Loading, PageHeader, Panel } from './ui';

const short = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function Stat({ label, value, note, href }: { label: string; value: string; note?: string; href?: string }) {
  const body = (
    <div className="h-full rounded-[6px] border border-ink/10 bg-[#fffdf9] p-5 transition hover:border-ink/25">
      <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-3 font-serif text-[36px] font-medium leading-none text-ink tabular-nums">{value}</p>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

/** Revenue per day: plain SVG bars, values in the title for screen readers and hover. */
function RevenueChart({ daily }: { daily: { date: string; total: number }[] }) {
  const max = Math.max(1, ...daily.map((d) => d.total));
  const W = 700;
  const H = 200;
  const gap = 8;
  const bw = (W - gap * (daily.length - 1)) / daily.length;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 28}`} className="h-auto w-full" role="img" aria-label="Revenue per day for the last 14 days">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={0} x2={W} y1={H - H * f} y2={H - H * f} stroke="currentColor" className="text-ink/[0.07]" />
        ))}
        {daily.map((d, i) => {
          const h = Math.max(d.total ? 3 : 1, (d.total / max) * (H - 12));
          const x = i * (bw + gap);
          return (
            <g key={d.date}>
              <title>{`${dayLabel(d.date)}: ${formatBDT(d.total)}`}</title>
              <rect x={x} y={H - h} width={bw} height={h} rx={2} className={d.total ? 'fill-maroon' : 'fill-ink/10'} />
              {i % 2 === daily.length % 2 && (
                <text x={x + bw / 2} y={H + 20} textAnchor="middle" className="fill-muted text-[11px]">
                  {dayLabel(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">Peak day {formatBDT(max === 1 ? 0 : max)} · cancelled orders excluded</figcaption>
    </figure>
  );
}

function TopProducts({ rows }: { rows: { productId: string; name: string; slug: string; image: string; quantity: number; revenue: number }[] }) {
  if (!rows.length) return <Empty>No sales in the last 90 days yet.</Empty>;
  const max = Math.max(...rows.map((r) => r.revenue));
  return (
    <ol className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.productId} className="flex items-center gap-3">
          <img src={r.image} alt="" className="h-10 w-10 shrink-0 rounded-[3px] bg-ink/5 object-contain" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <Link href={`/saree/${r.slug}`} className="truncate text-ink hover:underline">
                {r.name}
              </Link>
              <span className="shrink-0 tabular-nums text-ink">{formatBDT(r.revenue)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
              <div className="h-full rounded-full bg-gold" style={{ width: `${(r.revenue / max) * 100}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-muted">{r.quantity} sold</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Dashboard() {
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminApi.stats, refetchInterval: 60_000 });

  return (
    <>
      <PageHeader title="Dashboard" sub="Revenue counts every order that is not cancelled. Times are Dhaka time." />
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Revenue" value={`৳${short.format(data.revenue)}`} note={`${data.orders} orders all time`} />
            <Stat label="Orders today" value={String(data.ordersToday)} note={`${formatBDT(data.revenueToday)} today`} href="/admin/orders" />
            <Stat
              label="Pending"
              value={String(data.pending)}
              note={data.unpaidOnline ? `${data.unpaidOnline} online orders still unpaid` : 'Waiting for confirmation'}
              href="/admin/orders?status=PENDING"
            />
            <Stat label="Low stock" value={String(data.lowStock.length)} note="3 pieces or fewer" href="/admin/products?stock=low" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title="Last 14 days">
              <RevenueChart daily={data.daily} />
            </Panel>
            <Panel title="Top products" actions={<span className="text-xs text-muted">90 days, by revenue</span>}>
              <TopProducts rows={data.topProducts} />
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Running low" actions={<Link href="/admin/products?stock=low" className="text-xs text-maroon hover:underline">All products</Link>}>
              {data.lowStock.length ? (
                <ul className="divide-y divide-ink/[0.07]">
                  {data.lowStock.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-2.5">
                      <img src={p.images[0]} alt="" className="h-9 w-9 rounded-[3px] bg-ink/5 object-contain" />
                      <Link href={`/admin/products/${p.id}`} className="flex-1 truncate text-sm text-ink hover:underline">
                        {p.name}
                        {!p.published && <span className="ml-2 text-xs text-muted">(hidden)</span>}
                      </Link>
                      <span className={p.stock === 0 ? 'text-sm font-semibold text-crimson' : 'text-sm text-amber-800'}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Everything is well stocked.</Empty>
              )}
            </Panel>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <Stat label="Products" value={String(data.products)} href="/admin/products" />
              <Stat label="Customers" value={String(data.customers)} href="/admin/customers" />
              <Stat label="Bridal requests" value={String(data.bridalOpen)} note="not yet handled" href="/admin/bridal" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
