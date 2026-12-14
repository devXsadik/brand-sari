'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Layers, Sparkles, Trash2 } from 'lucide-react';
import type { Quote } from '@/types';
import { groupLines, useCart, type CartLine } from '@/store/cart';
import { formatBDT, typeLabel } from '@/lib/utils';
import { Media } from '@/components/ui/Media';
import { QtyStepper } from '@/components/ui/QtyStepper';

function bundleTitle(id: string, lines: CartLine[]) {
  if (id.startsWith('weave:')) return { icon: <Sparkles className="h-4 w-4" aria-hidden />, title: 'The Weave', sub: `${lines.length} silks woven as one` };
  const slug = id.slice('look:'.length);
  return { icon: <Layers className="h-4 w-4" aria-hidden />, title: 'Styled look', sub: slug.replace(/-/g, ' ') };
}

/** Bag contents grouped by bundle, with live server prices and stock warnings. */
export function BagLines({ quote, compact }: { quote?: Quote; compact?: boolean }) {
  const { lines, setQty, remove } = useCart();
  const priced = new Map(quote?.lines.map((l) => [`${l.productId}|${l.bundleId}`, l]));
  const issue = new Map(quote?.stockIssues.map((s) => [s.productId, s]));
  const gone = new Set(quote?.unavailable);
  const discountOf = new Map(quote?.bundles.map((b) => [b.bundleId, b.discount]));

  return (
    <div className="space-y-5">
      {groupLines(lines).map(([bundleId, group]) => {
        const head = bundleId ? bundleTitle(bundleId, group) : null;
        const saving = bundleId ? discountOf.get(bundleId) ?? 0 : 0;
        return (
          <section key={bundleId || 'singles'} className={bundleId ? 'rounded-card-lg border border-gold/40 bg-gold/[0.06] p-3' : ''} aria-label={head?.title ?? 'Pieces'}>
            {head && (
              <header className="mb-3 flex items-center justify-between gap-3 px-2 pt-1">
                <div className="flex items-center gap-2 text-maroon">
                  {head.icon}
                  <span className="font-heading text-sm font-semibold">{head.title}</span>
                  <span className="text-xs capitalize text-muted">· {head.sub}</span>
                </div>
                <div className="flex items-center gap-3">
                  {saving > 0 && <span className="rounded-full bg-crimson px-2.5 py-1 text-[11px] font-semibold text-white">−{formatBDT(saving)}</span>}
                  <button type="button" onClick={() => group.forEach((l) => remove(l.key))} className="text-xs font-medium text-muted underline-offset-4 hover:text-crimson hover:underline">
                    Remove all
                  </button>
                </div>
              </header>
            )}
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {group.map((l) => {
                  const live = priced.get(`${l.productId}|${l.bundleId ?? ''}`);
                  const price = live?.unitPrice ?? l.price;
                  const stock = issue.get(l.productId);
                  const unavailable = gone.has(l.productId);
                  return (
                    <motion.li
                      key={l.key}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -30, height: 0 }}
                      className="flex gap-4 rounded-2xl bg-white p-3 shadow-sm"
                    >
                      <Link href={`/saree/${l.slug}`} className={`relative shrink-0 overflow-hidden rounded-xl bg-[#efe9e2] ${compact ? 'h-16 w-14' : 'h-28 w-24'}`}>
                        {l.image && <Media src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{typeLabel[l.type] ?? l.type}</p>
                            <Link href={`/saree/${l.slug}`} className="block truncate font-heading text-[15px] font-semibold hover:underline">
                              {l.name}
                            </Link>
                            {live && live.unitPrice !== l.price && <p className="text-xs text-crimson">Price updated to {formatBDT(live.unitPrice)}</p>}
                          </div>
                          <button type="button" onClick={() => remove(l.key)} className="p-1 text-muted hover:text-crimson" aria-label={`Remove ${l.name}`}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {unavailable ? (
                          <p className="mt-auto text-sm font-medium text-crimson">No longer available — please remove it.</p>
                        ) : (
                          <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                            <QtyStepper size="sm" value={l.qty} onChange={(n) => setQty(l.key, n)} min={0} label={`Quantity of ${l.name}`} />
                            <span className="font-heading font-semibold tabular-nums">{formatBDT(price * l.qty)}</span>
                          </div>
                        )}
                        {stock && (
                          <p className="mt-2 text-xs font-medium text-crimson">
                            {stock.available ? `Only ${stock.available} left in total` : 'Sold out'}
                            {stock.available > 0 && (
                              <button type="button" className="ml-2 underline" onClick={() => setQty(l.key, Math.max(1, l.qty - (stock.requested - stock.available)))}>
                                Fix quantity
                              </button>
                            )}
                          </p>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </section>
        );
      })}
    </div>
  );
}
