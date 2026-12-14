import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { fetchers, apiStatus } from '@/lib/api';
import { makeServerQueryClient } from '@/lib/server-query';
import { ProductView } from '@/components/product/ProductView';

export const revalidate = 60;

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

// one request per render, shared by generateMetadata and the page
const getProduct = cache(async (slug: string) => {
  try {
    return await fetchers.product(slug);
  } catch (err) {
    if (apiStatus(err) === 404 || apiStatus(err) === 400) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return { title: 'Not found' };
  const description = p.description.slice(0, 155);
  return {
    title: `${p.name} — ${p.fabric ?? 'Handwoven'}`,
    description,
    alternates: { canonical: `/saree/${p.slug}` },
    openGraph: { title: p.name, description, type: 'website', images: p.images.slice(0, 1).map((url) => ({ url })) },
  };
}

export default async function SareePage({ params }: { params: { slug: string } }) {
  const p = await getProduct(params.slug);
  if (!p) notFound();

  const qc = makeServerQueryClient();
  qc.setQueryData(['product', params.slug], p);
  await Promise.all([
    qc.prefetchQuery({ queryKey: ['related', params.slug], queryFn: () => fetchers.related(params.slug) }),
    qc.prefetchQuery({ queryKey: ['stories'], queryFn: fetchers.stories }),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description,
    sku: p.slug,
    image: p.images.map((i) => new URL(i, SITE).toString()),
    material: p.fabric ?? undefined,
    color: p.colors.join(', ') || undefined,
    category: p.category?.name,
    brand: { '@type': 'Brand', name: 'RESHAM' },
    offers: {
      '@type': 'Offer',
      url: `${SITE}/saree/${p.slug}`,
      priceCurrency: 'BDT',
      price: p.price,
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <ProductView slug={params.slug} />
    </HydrationBoundary>
  );
}
