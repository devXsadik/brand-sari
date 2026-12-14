'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { LoaderCircle, Search, SlidersHorizontal, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/types';
import { fetchers } from '@/lib/api';
import { colorLabel, parseShopState, shopKey, shopQuery, shopStateToSearch, SORT_LABELS, type ShopState } from '@/lib/shop';
import { formatBDT, typeLabel } from '@/lib/utils';
import { useInView } from '@/hooks/useInView';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ProductCard } from './ProductCard';
import { FilterPanel } from './FilterPanel';
import { QuickView } from './QuickView';

export function ShopView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const state = useMemo(() => parseShopState(new URLSearchParams(params.toString())), [params]);
  const [quick, setQuick] = useState<Product | null>(null);
  const [sheet, setSheet] = useState(false);
  const [q, setQ] = useState(state.q ?? '');
  useEffect(() => setQ(state.q ?? ''), [state.q]);

  const setState = (patch: Partial<ShopState>) => {
    const next = shopStateToSearch({ ...state, ...patch });
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  // debounce typing into the URL
  useEffect(() => {
    if ((state.q ?? '') === q.trim()) return;
    const id = setTimeout(() => setState({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filters = useQuery({ queryKey: ['shop-filters'], queryFn: fetchers.shopFilters });
  const list = useInfiniteQuery({
    queryKey: shopKey(state),
    queryFn: ({ pageParam }) => fetchers.products(shopQuery(state, pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta && last.meta.page < last.meta.pages ? last.meta.page + 1 : undefined),
  });
  const products = list.data?.pages.flatMap((p) => p.data) ?? [];
  const total = list.data?.pages[0]?.meta?.total ?? 0;

  // infinite scroll
  const sentinel = useRef<HTMLDivElement>(null);
  const near = useInView(sentinel, '600px 0px');
  useEffect(() => {
    if (near && list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();
  }, [near, list]);

  const catName = filters.data?.categories.find((c) => c.slug === state.category)?.name;
  const active: { key: keyof ShopState | 'price'; label: string }[] = [
    state.category && { key: 'category' as const, label: catName ?? state.category },
    state.type && { key: 'type' as const, label: typeLabel[state.type] },
    state.fabric && { key: 'fabric' as const, label: state.fabric },
    state.color && { key: 'color' as const, label: colorLabel(state.color) },
    state.bridal && { key: 'bridal' as const, label: 'Bridal' },
    (state.min !== undefined || state.max !== undefined) && {
      key: 'price' as const,
      label: `${state.min !== undefined ? formatBDT(state.min) : 'Any'} – ${state.max !== undefined ? formatBDT(state.max) : 'any'}`,
    },
    state.q && { key: 'q' as const, label: `“${state.q}”` },
  ].filter(Boolean) as { key: keyof ShopState | 'price'; label: string }[];

  const clearOne = (k: keyof ShopState | 'price') => setState(k === 'price' ? { min: undefined, max: undefined } : { [k]: undefined });
  const clearAll = () => router.replace(pathname, { scroll: false });

  return (
    <div className="container-x pb-32 pt-28 sm:pt-32">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="overline">The atelier</p>
          <h1 className="mt-2 font-heading text-h2 font-semibold tracking-tight">
            Every silk, <span className="text-accent-grad">in one room.</span>
          </h1>
          <p className="mt-3 text-muted" aria-live="polite">
            {list.isLoading ? 'Unfolding the collection…' : `${total} ${total === 1 ? 'piece' : 'pieces'}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex h-11 min-w-0 flex-1 items-center rounded-full border border-ink/12 bg-white/80 pl-4 pr-2 focus-within:border-crimson/40 sm:w-64 sm:flex-none">
            <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden />
            <span className="sr-only">Search the shop</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search silks, fabrics…" className="h-full min-w-0 flex-1 bg-transparent px-2 text-sm outline-none" />
          </label>
          <label className="relative">
            <span className="sr-only">Sort by</span>
            <select
              value={state.sort}
              onChange={(e) => setState({ sort: e.target.value as ShopState['sort'] })}
              className="h-11 appearance-none rounded-full border border-ink/12 bg-white/80 pl-4 pr-9 text-sm font-medium outline-none focus:border-crimson/40"
            >
              {Object.entries(SORT_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted">▾</span>
          </label>
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters{active.length ? ` · ${active.length}` : ''}
          </button>
        </div>
      </header>

      {active.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {active.map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={() => clearOne(a.key)}
              className="inline-flex items-center gap-1.5 rounded-full bg-maroon/10 px-3 py-1.5 text-[13px] font-medium text-maroon transition hover:bg-maroon/15"
              aria-label={`Remove filter ${a.label}`}
            >
              {a.label} <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          ))}
          <button type="button" onClick={clearAll} className="ml-1 text-[13px] font-medium text-muted underline-offset-4 hover:text-crimson hover:underline">
            Clear all
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto pr-2 no-scrollbar" data-lenis-prevent>
            <FilterPanel filters={filters.data} state={state} onChange={setState} />
          </div>
        </aside>

        <section aria-label="Products">
          {list.isError ? (
            <div className="rounded-card bg-white p-10 text-center">
              <p className="font-heading text-lg font-semibold">The atelier is not answering.</p>
              <Button className="mt-4" onClick={() => list.refetch()}>
                Try again
              </Button>
            </div>
          ) : list.isLoading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i}>
                  <div className="aspect-[4/5] animate-pulse rounded-card bg-ink/5" />
                  <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-ink/5" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-card border border-dashed border-ink/15 p-12 text-center">
              <p className="font-heading text-xl font-semibold">Nothing on this shelf.</p>
              <p className="mt-2 text-muted">Try fewer filters — new weaves arrive every week.</p>
              <Button variant="ghost" className="mt-5" onClick={clearAll}>
                Clear filters
              </Button>
            </div>
          ) : (
            <motion.ul layout className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 2xl:grid-cols-4">
              <AnimatePresence initial={false}>
                {products.map((p, i) => (
                  <motion.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: (i % 12) * 0.03 } }}
                    exit={{ opacity: 0 }}
                  >
                    <ProductCard product={p} onQuickView={setQuick} priority={i < 3} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}

          <div ref={sentinel} className="flex h-24 items-center justify-center" aria-hidden={!list.isFetchingNextPage}>
            {list.isFetchingNextPage && <LoaderCircle className="h-6 w-6 animate-spin text-crimson" aria-label="Loading more" />}
            {!list.hasNextPage && products.length > 12 && <p className="text-sm text-muted">You have seen every piece.</p>}
          </div>
        </section>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} label="Filters" className="sm:max-w-lg">
        <div className="p-6 pt-7">
          <h2 className="mb-6 font-heading text-2xl font-semibold">Filters</h2>
          <FilterPanel filters={filters.data} state={state} onChange={setState} />
          <div className="sticky bottom-0 -mx-6 mt-4 flex gap-3 border-t border-ink/10 bg-bg px-6 py-4">
            <Button variant="ghost" className="flex-1" onClick={clearAll}>
              Clear
            </Button>
            <Button className="flex-[2]" onClick={() => setSheet(false)}>
              Show {total} {total === 1 ? 'piece' : 'pieces'}
            </Button>
          </div>
        </div>
      </Modal>

      <QuickView product={quick} onClose={() => setQuick(null)} />
    </div>
  );
}
