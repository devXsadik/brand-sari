import Link from 'next/link';
import { cn } from '@/lib/utils';

/** Serif wordmark. tone="light" for dark grounds (footer, menus), "dark" for ivory. */
export function Logo({ className, tagline = true, tone = 'light' }: { className?: string; tagline?: boolean; tone?: 'light' | 'dark' }) {
  return (
    <Link
      href="/"
      aria-label="RESHAM home"
      className={cn('group flex flex-col items-center leading-none', tone === 'light' ? 'text-[#f6ecdc]' : 'text-maroon-deep', className)}
    >
      <span className="font-serif text-[25px] font-medium tracking-[0.34em] [margin-right:-0.34em]">RESHAM</span>
      {tagline && (
        <span className={cn('mt-1 flex items-center gap-2 font-serif text-[11px] italic tracking-wide', tone === 'light' ? 'text-gold' : 'text-gold')}>
          <span className="h-px w-4 bg-current opacity-60" aria-hidden />
          handwoven silks · Dhaka
          <span className="h-px w-4 bg-current opacity-60" aria-hidden />
        </span>
      )}
    </Link>
  );
}
