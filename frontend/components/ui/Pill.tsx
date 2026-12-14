import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted backdrop-blur', className)}>
      {children}
    </span>
  );
}
