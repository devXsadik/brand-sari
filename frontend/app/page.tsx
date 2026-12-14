import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { fetchers } from '@/lib/api';
import { BRIDAL_QUERY, PICK_A_SILK_QUERY, WEAVE_QUERY, rackQuery } from '@/lib/constants';
import { makeServerQueryClient } from '@/lib/server-query';
import { Hero } from '@/components/sections/Hero';
import { TryTheLook } from '@/components/sections/TryTheLook';
import { PickASilk } from '@/components/sections/PickASilk';
import { TheRack } from '@/components/sections/TheRack';
import { TheMuse } from '@/components/sections/TheMuse';
import { StoryViewer } from '@/components/sections/StoryViewer';
import { Bridal } from '@/components/sections/Bridal';
import { TheWeave } from '@/components/sections/TheWeave';
import { TheLooms } from '@/components/sections/TheLooms';
import { KindWords } from '@/components/sections/KindWords';

export const revalidate = 60;

export default async function HomePage() {
  const qc = makeServerQueryClient();
  // prefetch in parallel (keys mirror lib/queries.ts); failures are swallowed, the client retries
  await Promise.all([
    qc.prefetchQuery({ queryKey: ['looks'], queryFn: fetchers.looks }),
    qc.prefetchQuery({ queryKey: ['marquee'], queryFn: fetchers.marquee }),
    qc.prefetchQuery({ queryKey: ['testimonials'], queryFn: fetchers.testimonials }),
    qc.prefetchQuery({ queryKey: ['facets'], queryFn: fetchers.facets }),
    qc.prefetchQuery({ queryKey: ['stories'], queryFn: fetchers.stories }),
    qc.prefetchQuery({ queryKey: ['muse'], queryFn: fetchers.muse }),
    qc.prefetchQuery({ queryKey: ['weave-offer'], queryFn: fetchers.weaveOffer }),
    qc.prefetchQuery({ queryKey: ['products', PICK_A_SILK_QUERY], queryFn: () => fetchers.productList(PICK_A_SILK_QUERY) }),
    qc.prefetchQuery({ queryKey: ['products', WEAVE_QUERY], queryFn: () => fetchers.productList(WEAVE_QUERY) }),
    qc.prefetchQuery({ queryKey: ['products', BRIDAL_QUERY], queryFn: () => fetchers.productList(BRIDAL_QUERY) }),
    qc.prefetchQuery({ queryKey: ['products', rackQuery('all')], queryFn: () => fetchers.productList(rackQuery('all')) }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Hero />
      <TryTheLook />
      <PickASilk />
      <TheLooms />
      <TheRack />
      <TheMuse />
      <Bridal />
      <KindWords />
      <TheWeave />
      <StoryViewer />
    </HydrationBoundary>
  );
}
