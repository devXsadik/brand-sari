import Link from 'next/link';
import { Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({ className, tagline = true }: { className?: string; tagline?: boolean }) {
  return (
    <Link href="/" aria-label="RESHAM home" className={cn('group flex items-center gap-2.5 text-white', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-gold/15 ring-1 ring-gold/40 transition-transform duration-500 ease-silk group-hover:rotate-[-8deg]">
        <Crown className="h-[18px] w-[18px] text-gold" strokeWidth={1.8} aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-heading text-[17px] font-bold tracking-[0.18em]">RESHAM</span>
        {tagline && <span className="mt-1 font-accent text-[10px] italic tracking-wide text-gold/90">handwoven silks · Dhaka</span>}
      </span>
    </Link>
  );
}
