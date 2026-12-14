'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { Gem } from 'lucide-react';
import type { Product } from '@/types';
import { gsap, useGSAP } from '@/lib/gsap';
import { useBridalSilks } from '@/lib/queries';
import { formatBDT } from '@/lib/utils';
import { Media } from '@/components/ui/Media';
import { BridalForm } from './BridalForm';

// faint zari jaal tiled over the maroon (same generator as the fabric textures)
const JAAL = '/media/texture?s=4a0811&b=7a1424&pat=zari';

export function Bridal() {
  const { data: silks = [] } = useBridalSilks();
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // slow parallax inside each card
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -7 },
          { yPercent: 7, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
      });
      gsap.from('[data-bridal-card]', {
        y: 60,
        autoAlpha: 0,
        duration: 1.1,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: { trigger: '[data-bridal-grid]', start: 'top 80%' },
      });
    },
    { scope: root, dependencies: [silks.length] },
  );

  return (
    <section ref={root} id="bridal" aria-labelledby="bridal-title" className="relative px-2 py-10 sm:px-4">
      <div
        className="relative overflow-clip rounded-[36px] bg-[radial-gradient(120%_80%_at_20%_0%,#8c1c2b_0%,#5a0a16_45%,#2a0409_100%)] py-20 text-white sm:rounded-[48px] sm:py-28"
        style={{ boxShadow: '0 60px 120px -40px rgba(58,6,14,.6)' }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.18] [background-size:64px]" style={{ backgroundImage: `url("${JAAL}")` }} />
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-gold/20 blur-[120px]" />

        <div className="container-x relative">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <p className="mb-5 flex items-center gap-2 font-heading text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">
                <Gem className="h-3.5 w-3.5" aria-hidden /> Bridal · Benarasi
              </p>
              <h2 id="bridal-title" className="text-h2 font-semibold text-white/95">
                Heirloom silks for the day that{' '}
                <span className="bg-[linear-gradient(100deg,#f6dc8b_0%,#e9b949_40%,#fff1c1_55%,#c9932e_100%)] bg-clip-text font-accent font-medium italic text-transparent">
                  matters.
                </span>
              </h2>
            </div>
            <p className="max-w-md text-[17px] leading-relaxed text-white/70 lg:justify-self-end">
              Pure-zari Benarasi and Katan, woven to order on Varanasi and Mirpur looms. Each comes with a tailored blouse, a keepsake box and a private fitting in our Dhanmondi salon.
            </p>
          </div>

          <div data-bridal-grid className="no-scrollbar -mx-5 mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:gap-5">
            {silks.map((p, i) => (
              <BridalCard key={p.id} product={p} offset={i % 2 === 1} />
            ))}
          </div>

          <BridalForm />
        </div>
      </div>
    </section>
  );
}

function BridalCard({ product, offset }: { product: Product; offset: boolean }) {
  return (
    <Link
      href={`/saree/${product.slug}`}
      data-bridal-card
      className={`group relative block aspect-[3/4.4] w-[72vw] shrink-0 snap-center overflow-hidden rounded-[26px] ring-1 ring-gold/25 transition-shadow duration-700 hover:shadow-[0_0_0_1px_rgba(233,185,73,.6),0_30px_80px_-20px_rgba(233,185,73,.35)] sm:w-auto ${offset ? 'lg:translate-y-10' : ''}`}
      style={{ background: `radial-gradient(120% 80% at 50% 10%, ${product.cardColor ?? '#c8102e'} 0%, #3a060e 85%)` }}
    >
      {/* arch window */}
      <div className="absolute inset-x-[12%] bottom-0 top-[8%] rounded-t-full border border-gold/30 bg-white/[0.04]" />

      {/* parallax model */}
      <div data-parallax className="absolute inset-x-0 -bottom-[6%] top-[4%]">
        {product.cutoutImage && (
          <Media src={product.cutoutImage} alt={`${product.name} bridal ${product.fabric}`} fill sizes="(min-width:1024px) 22vw, 70vw" className="object-contain object-bottom drop-shadow-[0_30px_30px_rgba(0,0,0,.45)]" />
        )}
      </div>

      {/* gold-foil shimmer: a bright band sweeps across on hover */}
      <div
        className="pointer-events-none absolute inset-0 bg-[length:250%_100%] bg-[position:150%_0] opacity-0 mix-blend-color-dodge transition-[background-position,opacity] duration-[1400ms] ease-silk group-hover:bg-[position:-50%_0] group-hover:opacity-100"
        style={{ backgroundImage: 'linear-gradient(110deg, transparent 35%, rgba(255,215,140,.55) 48%, rgba(255,245,210,.85) 50%, rgba(255,215,140,.55) 52%, transparent 65%)' }}
      />

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1d0206] via-[#1d0206]/70 to-transparent p-5 pt-16">
        <p className="font-heading text-[10px] font-bold uppercase tracking-[0.24em] text-gold">{product.fabric}</p>
        <p className="mt-1 font-heading text-xl font-semibold">{product.name}</p>
        <div className="mt-1 flex items-baseline gap-2 font-heading tabular-nums">
          <span className="text-white/90">{formatBDT(product.price)}</span>
          {product.comparePrice && <s className="text-sm text-white/40">{formatBDT(product.comparePrice)}</s>}
        </div>
      </div>
    </Link>
  );
}
