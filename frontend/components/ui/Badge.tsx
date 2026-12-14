import { cn } from '@/lib/utils';

/** Small maroon count bubble used on navbar icons. */
export function Badge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        'absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-maroon px-1 text-[9.5px] font-semibold leading-none text-[#f6ecdc] ring-2 ring-bg',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
