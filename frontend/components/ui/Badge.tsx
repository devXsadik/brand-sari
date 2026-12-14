import { cn } from '@/lib/utils';

/** Small gold count bubble used on navbar icons. */
export function Badge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        'absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 font-heading text-[10px] font-bold leading-none text-maroon-deep ring-2 ring-maroon',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
