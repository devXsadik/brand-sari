'use client';

import { motion } from 'framer-motion';
import { RefreshCw, Scissors, ShieldCheck, Truck } from 'lucide-react';
import { useTestimonials } from '@/lib/queries';
import { cn } from '@/lib/utils';

const PROMISES = [
  [ShieldCheck, 'Certificate of authenticity', 'Signed by the weaver, with every piece'],
  [Scissors, 'Blouse tailoring', 'Included on bridal sarees'],
  [Truck, 'All 64 districts', '৳80 in Dhaka, ৳150 elsewhere'],
  [RefreshCw, '7-day exchange', 'Unworn pieces, tags on'],
] as const;

/** Customer quotes, managed in /admin/testimonials. The quotes block hides itself when there are none. */
export function KindWords() {
  const { data } = useTestimonials();
  const words = (data ?? []).slice(0, 3);

  return (
    <section aria-labelledby="words-title" className="relative py-24 sm:py-32">
      <div className="container-x">
        <div className="mx-auto max-w-[760px] text-center">
          <p className="overline">{words.length ? 'Kind words' : 'Our promise'}</p>
          <h2 id="words-title" className="mt-5 text-h2 font-medium text-ink">
            {words.length ? (
              <>
                Worn on the days <span className="text-accent-grad">that mattered.</span>
              </>
            ) : (
              <>
                Made to be <span className="text-accent-grad">kept.</span>
              </>
            )}
          </h2>
        </div>

        {words.length > 0 && (
          <div className={cn('mt-16 grid border-y border-ink/10 md:divide-x md:divide-ink/10', words.length === 3 ? 'md:grid-cols-3' : words.length === 2 && 'md:grid-cols-2')}>
            {words.map((w, i) => (
              <motion.figure
                key={w.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-10% 0px' }}
                transition={{
                  duration: 0.9,
                  delay: i * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col border-b border-ink/10 px-2 py-12 last:border-b-0 md:border-b-0 md:px-10"
              >
                <span aria-hidden className="font-serif text-[64px] leading-[0.5] text-gold">
                  &ldquo;
                </span>
                <blockquote className="mt-4 flex-1 font-serif text-[23px] italic leading-[1.4] text-ink">{w.quote}</blockquote>
                <figcaption className="mt-8">
                  <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-ink">{w.name}</p>
                  {w.detail && <p className="mt-1 text-[13px] text-muted">{w.detail}</p>}
                </figcaption>
              </motion.figure>
            ))}
          </div>
        )}

        <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(([Icon, title, body]) => (
            <li key={title} className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/50 text-maroon">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.4} aria-hidden />
              </span>
              <div>
                <p className="font-serif text-[19px] font-medium leading-tight text-ink">{title}</p>
                <p className="mt-1 text-[13px] text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
