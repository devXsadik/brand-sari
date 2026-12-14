'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Layers, ShoppingBag, Truck } from 'lucide-react';
import { useRef, useState } from 'react';
import { fetchers } from '@/lib/api';
import { useStories } from '@/lib/queries';
import { addToBag } from '@/lib/bag';
import { useCart } from '@/store/cart';
import { useStory } from '@/store/story';
import { toast } from '@/store/toast';
import { flyToBag } from '@/lib/fly-to-bag';
import { blouseNote, careFor, fabricNote } from '@/lib/product-info';
import { COLOR_HEX, colorLabel } from '@/lib/shop';
import { cn, formatBDT, pieceLabel, typeLabel } from '@/lib/utils';
import { Price } from '@/components/ui/Price';
import { Button } from '@/components/ui/Button';
import { QtyStepper } from '@/components/ui/QtyStepper';
import { WishButton } from '@/components/ui/WishButton';
import { Media } from '@/components/ui/Media';
import { ProductCard, stockNote } from '@/components/shop/ProductCard';
import { QuickView } from '@/components/shop/QuickView';
import { StoryViewer } from '@/components/sections/StoryViewer';
import { Gallery } from './Gallery';
import { Accordion } from './Accordion';
import type { Product } from '@/types';

export function ProductView({ slug }: { slug: string }) {
  const { data: p } = useQuery({ queryKey: ['product', slug], queryFn: () => fetchers.product(slug) });
  const { data: related = [] } = useQuery({ queryKey: ['related', slug], queryFn: () => fetchers.related(slug) });
  const { data: stories = [] } = useStories();
  const openStory = useStory((s) => s.openAt);
  const addMany = useCart((s) => s.addMany);
  const [qty, setQty] = useState(1);
  const [quick, setQuick] = useState<Product | null>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  const lookBtn = useRef<HTMLButtonElement>(null);

  if (!p) return null; // server prefetch guarantees data; notFound() handles the rest

  const storyIndex = stories.findIndex((s) => s.product?.id === p.id);
  const story = storyIndex >= 0 ? stories[storyIndex] : null;
  const look = p.lookItems[0]?.look;
  const lookPieces = look?.items.map((i) => i.product) ?? [];
  const lookTotal = lookPieces.reduce((s, x) => s + x.price, 0);
  const note = stockNote(p);
  const maxQty = Math.max(1, Math.min(10, p.stock));
  const soldOut = p.stock <= 0;

  const addLook = () => {
    const available = lookPieces.filter((x) => x.stock > 0);
    if (!look || !available.length) return;
    addMany(available, `look:${look.slug}`);
    available.forEach((x, n) => flyToBag(lookBtn.current, x.images[0] ?? '', n * 0.08));
    toast({ title: `${look.name} is in your bag`, body: `${available.length} pieces · ${formatBDT(available.reduce((s, x) => s + x.price, 0))}`, image: look.items[0]?.product.images[0] });
  };

  return (
    <div className="pb-32 pt-24 sm:pt-28">
      <div className="container-x">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-[13px] text-muted">
          <Link href="/" className="hover:text-ink">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          {p.category && (
            <>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              <Link href={`/shop?category=${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span aria-current="page" className="text-ink">{p.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <Gallery
            images={p.images.length ? p.images : [p.cutoutImage ?? '']}
            name={p.name}
            tint={p.cardColor}
            drape={story ? { poster: story.posterUrl ?? story.mediaUrl, onPlay: () => openStory(storyIndex) } : undefined}
          />

          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-[12px] font-semibold uppercase tracking-[0.22em] text-crimson">
              {p.fabric ?? typeLabel[p.type]}
              {p.isBridal && <span className="ml-2 rounded-full bg-maroon px-2 py-0.5 text-[10px] text-gold">Bridal</span>}
            </p>
            <h1 className="mt-2 font-heading text-[clamp(34px,4vw,54px)] font-semibold leading-[1.02] tracking-tight">{p.name}</h1>
            <div className="mt-4 flex items-center gap-3">
              <Price value={p.price} compare={p.comparePrice} className="text-[28px]" />
              {p.comparePrice && p.comparePrice > p.price && (
                <span className="rounded-full bg-crimson/10 px-2.5 py-1 text-xs font-semibold text-crimson">
                  Save {formatBDT(p.comparePrice - p.price)}
                </span>
              )}
            </div>
            <p className={cn('mt-2 text-sm font-medium', note ? 'text-crimson' : 'text-[#1f7a4a]')}>{note?.label ?? 'In stock · ready to ship'}</p>

            <p className="mt-6 text-[15px] leading-relaxed text-muted">{p.description}</p>

            {p.colors.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Woven in</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {p.colors.map((c) => (
                    <li key={c}>
                      <Link
                        href={`/shop?color=${c}`}
                        className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 py-1 pl-1 pr-3 text-[13px] transition hover:border-ink/30"
                        aria-label={`More in ${colorLabel(c)}`}
                      >
                        <span className="h-5 w-5 rounded-full ring-1 ring-ink/10" style={{ background: COLOR_HEX[c] ?? '#999' }} />
                        {colorLabel(c)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <QtyStepper value={Math.min(qty, maxQty)} onChange={setQty} max={maxQty} />
              <Button
                ref={addBtn}
                size="lg"
                className="min-w-[200px] flex-1"
                disabled={soldOut}
                icon={<ShoppingBag className="h-4 w-4" aria-hidden />}
                onClick={() => addToBag(p, Math.min(qty, maxQty), addBtn.current)}
              >
                {soldOut ? 'Sold out' : `Add to bag · ${formatBDT(p.price * Math.min(qty, maxQty))}`}
              </Button>
              <WishButton product={p} withLabel />
            </div>

            <p className="mt-4 flex items-start gap-2 text-sm text-muted">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              Delivery ৳80 inside Dhaka (1–2 days), ৳150 elsewhere (2–5 days). Cash on delivery or bKash, Nagad and cards.
            </p>

            <div className="mt-8">
              <Accordion
                items={[
                  { title: 'The fabric', body: <p>{fabricNote(p.fabric)}</p> },
                  {
                    title: 'Care',
                    body: (
                      <ul className="list-disc space-y-1 pl-5">
                        {careFor(p.fabric).map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    ),
                  },
                  { title: p.type === 'SAREE' ? 'Blouse piece' : 'Fit & finish', body: <p>{blouseNote(p.type)}</p> },
                  {
                    title: 'Delivery & returns',
                    body: <p>Free exchange within 7 days if the piece is unworn with its tags. Bridal and made-to-order pieces are final sale. Questions? Call 01711-000000.</p>,
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {look && lookPieces.length > 1 && (
        <section aria-labelledby="ctl-title" className="container-x mt-24">
          <div className="overflow-hidden rounded-card-lg bg-maroon-grad p-6 text-white sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-accent text-lg italic text-gold">Styled in “{look.name}”</p>
                <h2 id="ctl-title" className="mt-1 font-heading text-h2 font-semibold tracking-tight">
                  Complete the <span className="text-gold">look.</span>
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-heading text-2xl font-semibold tabular-nums">{formatBDT(lookTotal)}</span>
                <Button ref={lookBtn} variant="gold" icon={<Layers className="h-4 w-4" aria-hidden />} onClick={addLook}>
                  Add all {lookPieces.length} pieces
                </Button>
              </div>
            </div>
            <ul className="no-scrollbar -mx-6 mt-8 flex snap-x gap-4 overflow-x-auto px-6 sm:mx-0 sm:px-0">
              {lookPieces.map((x) => (
                <li key={x.id} className="w-40 shrink-0 snap-start sm:w-48">
                  <Link href={`/saree/${x.slug}`} className="group block">
                    <div className={cn('relative aspect-square overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/10 transition group-hover:ring-gold/60', x.id === p.id && 'ring-2 ring-gold')}>
                      <Media src={x.images[0] ?? ''} alt={x.name} fill sizes="192px" className="object-contain p-3 transition duration-500 group-hover:scale-105" />
                    </div>
                    <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold/80">{pieceLabel(x)}</p>
                    <p className="truncate text-sm font-medium">{x.name}</p>
                    <p className="text-sm text-white/70 tabular-nums">{formatBDT(x.price)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="rel-title" className="container-x mt-24">
          <h2 id="rel-title" className="font-heading text-h2 font-semibold tracking-tight">
            You may also <span className="text-accent-grad">love.</span>
          </h2>
          <ul className="no-scrollbar -mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0">
            {related.map((x) => (
              <li key={x.id} className="w-[62vw] shrink-0 snap-start sm:w-64">
                <ProductCard product={x} onQuickView={setQuick} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <QuickView product={quick} onClose={() => setQuick(null)} />
      <StoryViewer />
    </div>
  );
}
