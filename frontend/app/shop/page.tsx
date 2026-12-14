import type { Metadata } from 'next';
import { Suspense } from 'react';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { fetchers } from '@/lib/api';
import { makeServerQueryClient } from '@/lib/server-query';
import { parseShopState, shopKey, shopQuery } from '@/lib/shop';
import { ShopView } from '@/components/shop/ShopView';

export const metadata: Metadata = {
  title: 'Shop handwoven sarees',
  description: 'Jamdani, Rajshahi silk, Katan, Tangail, Muslin and bridal Benarasi — filter by fabric, colour and price.',
  alternates: { canonical: '/shop' },
};

export default async function ShopPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const state = parseShopState(searchParams);
  const qc = makeServerQueryClient();
  await Promise.all([
    qc.prefetchQuery({ queryKey: ['shop-filters'], queryFn: fetchers.shopFilters }),
    qc.prefetchInfiniteQuery({
      queryKey: shopKey(state),
      queryFn: () => fetchers.products(shopQuery(state, 1)),
      initialPageParam: 1,
      getNextPageParam: (last: { meta?: { page: number; pages: number } }) => (last.meta && last.meta.page < last.meta.pages ? last.meta.page + 1 : undefined),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <ShopView />
      </Suspense>
    </HydrationBoundary>
  );
}
