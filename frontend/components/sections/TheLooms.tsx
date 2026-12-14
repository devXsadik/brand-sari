'use client';

import { motion } from 'framer-motion';

const JAMDANI = '/media/texture?s=0b6e70&b=f2d27a&pat=jamdani';
const BUTI = '/media/texture?s=b3121f&b=e9b949&pat=buti';

const STEPS = [
  ['Spun', 'Mulberry and muga silk, reeled by hand.'],
  ['Dyed', 'Madder, indigo and turmeric, in small batches.'],
  ['Woven', 'Every motif added thread by thread on a pit loom.'],
  ['Finished', 'Washed, pressed and signed by its weaver.'],
] as const;

const rise = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-12% 0px' },
  transition: { duration: 1, ease: [0.22, 1, 0.36, 1] },
} as const;

/** The craft story: where and how a RESHAM saree is made. */
export function TheLooms() {
  return (
    <section id="the-looms" aria-labelledby="looms-title" className="relative py-24 sm:py-36">
      <div className="container-x grid items-center gap-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-24">
        {/* framed fabric */}
        <motion.figure {...rise} className="relative mx-auto w-full max-w-[520px] pb-10 pr-10">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-maroon-deep shadow-lift">
            <div className="absolute inset-0 scale-110 [background-size:150px]" style={{ backgroundImage: `url("${JAMDANI}")` }} />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(20_8_6/0.72)_0%,rgb(20_8_6/0.15)_45%,rgb(20_8_6/0.35)_100%)]" />
            <div className="absolute inset-4 rounded-[2px] border border-[#f6ecdc]/30" />
            <figcaption className="absolute left-8 top-8 max-w-[70%] text-[#f6ecdc]">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#f6ecdc]/70">Detail · Jamdani</p>
              <p className="mt-2 font-serif text-[22px] italic leading-snug">A motif woven by hand, one thread at a time.</p>
            </figcaption>
          </div>
          <div
            aria-hidden
            className="absolute bottom-0 right-0 aspect-square w-[38%] rounded-[3px] border-[10px] border-bg shadow-soft [background-size:90px]"
            style={{ backgroundImage: `url("${BUTI}")` }}
          />
        </motion.figure>

        {/* story */}
        <div>
          <motion.p {...rise} className="overline flex items-center gap-4">
            <span className="h-px w-10 bg-gold" aria-hidden /> The looms
          </motion.p>
          <motion.h2 {...rise} id="looms-title" className="mt-6 text-h2 font-medium text-ink">
            Eight weeks, <span className="text-accent-grad">one saree.</span>
          </motion.h2>
          <motion.p {...rise} className="mt-8 max-w-[520px] text-[16px] leading-[1.8] text-muted">
            Our silks are woven by forty-two master weavers in Tangail, Rajshahi and Rupganj, on looms their families have worked for generations. Nothing is printed and nothing is rushed: a single Jamdani can take two months to leave the loom.
          </motion.p>

          <motion.blockquote {...rise} className="mt-10 max-w-[520px] border-l border-gold pl-6">
            <p className="font-serif text-[26px] italic leading-snug text-ink">&ldquo;Every saree remembers the hands that wove it.&rdquo;</p>
            <footer className="mt-3 text-[10.5px] uppercase tracking-[0.22em] text-muted">A master weaver, Tangail</footer>
          </motion.blockquote>

          <ol className="mt-14 grid grid-cols-2 gap-x-8 gap-y-8 border-t border-ink/10 pt-8 sm:grid-cols-4">
            {STEPS.map(([title, body], i) => (
              <motion.li key={title} {...rise} transition={{ ...rise.transition, delay: 0.08 * i }}>
                <span className="font-serif text-[15px] italic text-gold">0{i + 1}</span>
                <p className="mt-1 font-serif text-[22px] font-medium text-ink">{title}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{body}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
