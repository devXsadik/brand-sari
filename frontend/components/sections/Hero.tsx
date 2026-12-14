'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { useLooks } from '@/lib/queries';
import { useUi } from '@/store/ui';
import { formatBDT } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Media } from '@/components/ui/Media';
import { SplitWords } from '@/components/ui/SplitWords';
import { scrollToSection } from '@/components/layout/PillNavbar';

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const introDone = useUi((s) => s.introDone);
  const { data: looks } = useLooks();
  const trio = looks?.slice(0, 3) ?? [];
  const featured = trio[0]?.items[0]?.product;

  // entrance — waits for the curtain
  useGSAP(
    () => {
      if (!introDone) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      if (reduce) {
        tl.from('[data-hero-fade]', { autoAlpha: 0, duration: 0.6, stagger: 0.05 });
        return;
      }
      tl.from('[data-word]', { yPercent: 110, duration: 1.1, stagger: 0.05 })
        .from('[data-hero-fade]', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.08 }, '<0.35')
        .from('[data-hero-arch]', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 32px 32px)', duration: 1.4, ease: 'expo.out' }, 0)
        .from('[data-hero-model]', { yPercent: 18, autoAlpha: 0, duration: 1.4, stagger: 0.12, ease: 'expo.out' }, 0.15)
        .from('[data-hero-tag]', { autoAlpha: 0, scale: 0.8, y: 10, duration: 0.8, stagger: 0.1, ease: 'back.out(1.7)' }, 0.9);
    },
    { scope: root, dependencies: [introDone, trio.length] },
  );

  // scroll parallax
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.utils.toArray<HTMLElement>('[data-depth]').forEach((el) => {
        const depth = Number(el.dataset.depth);
        gsap.to(el, {
          yPercent: -depth * 12,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
        });
      });
    },
    { scope: root, dependencies: [trio.length] },
  );

  return (
    <section ref={root} id="home" aria-labelledby="hero-title" className="relative overflow-clip pt-32 sm:pt-36">
      <div className="container-x grid items-center gap-10 pb-16 lg:min-h-[calc(100svh-var(--marquee-h))] lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-10">
        <div className="relative z-10 max-w-[640px]">
          <p data-hero-fade className="overline mb-8 flex items-center gap-4">
            <span className="h-px w-10 bg-gold" aria-hidden /> Handwoven in Bangladesh
          </p>
          <h1 id="hero-title" className="text-h1 font-medium text-ink/90">
            <SplitWords text="Silk, woven slow. Worn like" />
            <SplitWords text="heritage." wordClassName="text-accent-grad" />
          </h1>
          <p data-hero-fade className="mt-8 max-w-[440px] text-[16px] leading-[1.75] text-muted">
            Jamdani, Rajshahi silk, Katan and Benarasi, handwoven across Bangladesh and styled in our Dhaka atelier, blouse to bangles.
          </p>
          <div data-hero-fade className="mt-10 flex flex-wrap items-center gap-6">
            <Button size="lg" arrow onClick={() => scrollToSection('pick-a-silk')}>
              Explore the collection
            </Button>
            <button
              type="button"
              onClick={() => scrollToSection('try-the-look')}
              className="border-b border-ink/30 pb-1 text-[11.5px] font-medium uppercase tracking-[0.2em] text-ink transition hover:border-maroon hover:text-maroon"
            >
              Try the look
            </button>
          </div>
          <dl data-hero-fade className="mt-14 grid max-w-[440px] grid-cols-3 divide-x divide-ink/10 border-t border-ink/10 pt-6">
            {[
              ['6', 'heritage weaves'],
              ['42', 'master weavers'],
              ['8', 'looks, styled'],
            ].map(([n, l]) => (
              <div key={l} className="px-5 first:pl-0">
                <dt className="sr-only">{l}</dt>
                <dd className="font-serif text-[40px] font-medium leading-none text-maroon">{n}</dd>
                <dd className="mt-2 text-[10.5px] uppercase tracking-[0.18em] text-muted">{l}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* stage */}
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[560px] lg:max-w-none">
          <div
            data-hero-arch
            data-depth="0.4"
            className="absolute inset-x-[8%] bottom-[4%] top-0 overflow-hidden rounded-b-[6px] rounded-t-full bg-[radial-gradient(120%_80%_at_50%_10%,#8e1a2a_0%,#5c0d17_55%,#2c050b_100%)] shadow-lift"
          >
            <div className="absolute inset-3 rounded-b-[3px] rounded-t-full border border-gold/35" />
            <div className="absolute inset-[22px] rounded-b-[2px] rounded-t-full border border-gold/15" />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/40 to-transparent" />
            <div className="absolute left-1/2 top-[12%] h-[45%] w-[70%] -translate-x-1/2 rounded-full bg-[#ffcf8a]/25 blur-3xl" />
          </div>

          <div className="absolute inset-0">
            {trio.map((look, i) => {
              const pos = [
                'left-1/2 -translate-x-1/2 h-[92%] z-20',
                'left-[2%] h-[70%] z-10 opacity-90',
                'right-[2%] h-[70%] z-10 opacity-90',
              ][i];
              return (
                <div key={look.id} className={`absolute bottom-[3%] aspect-[2/5] ${pos}`}>
                  <div data-depth={i === 0 ? 1 : 1.8} className="h-full w-full">
                    <div data-hero-model className="relative h-full w-full">
                      <Media src={look.modelImage} alt={look.name} fill priority={i === 0} sizes="(min-width:1024px) 20vw, 40vw" className="object-contain object-bottom drop-shadow-[0_30px_30px_rgba(0,0,0,.35)]" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {featured && (
            <>
              <div data-hero-tag data-depth="2.4" className="glass absolute left-0 top-[18%] z-30 hidden rounded-[4px] px-5 py-4 sm:block">
                <p className="overline !text-[9px] !tracking-[0.26em]">{featured.fabric}</p>
                <p className="mt-1.5 font-serif text-[22px] font-medium leading-none">{featured.name}</p>
                <p className="mt-2 text-[13px] tabular-nums text-muted">{formatBDT(featured.price)}</p>
              </div>
              <div data-hero-tag data-depth="3" className="glass absolute bottom-[14%] right-0 z-30 flex items-center gap-3 rounded-[4px] px-4 py-3">
                <span className="h-px w-6 bg-gold" />
                <span className="font-serif text-[15px] italic">Eight weeks on the loom</span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
