import { cn } from '@/lib/utils';

/** Wraps each word in a mask so GSAP can slide `[data-word]` up from below. */
export function SplitWords({ text, className, wordClassName }: { text: string; className?: string; wordClassName?: string }) {
  return (
    <span className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span data-word className={cn('inline-block will-change-transform', wordClassName)}>
            {w}
          </span>
          {' '}
        </span>
      ))}
    </span>
  );
}
