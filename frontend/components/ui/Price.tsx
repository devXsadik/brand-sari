import { cn, formatBDT } from '@/lib/utils';

export function Price({ value, compare, className }: { value: number; compare?: number | null; className?: string }) {
  return (
    <span className={cn('inline-flex items-baseline gap-2 font-heading font-semibold tabular-nums', className)}>
      <span>{formatBDT(value)}</span>
      {compare && compare > value ? <s className="text-[0.8em] font-medium opacity-50">{formatBDT(compare)}</s> : null}
    </span>
  );
}
