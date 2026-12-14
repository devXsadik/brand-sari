import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'crimson' | 'gold' | 'ghost' | 'dark' | 'light';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  crimson: 'bg-maroon text-[#f8efe2] hover:bg-maroon-deep',
  gold: 'bg-gold text-maroon-deep hover:bg-[#d6b066]',
  dark: 'bg-ink text-[#f8efe2] hover:bg-black',
  light: 'bg-[#fffdf9] text-ink hover:bg-white',
  ghost: 'border border-ink/25 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-[#f8efe2]',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 gap-2 px-4 text-[10.5px]',
  md: 'h-12 gap-3 px-6 text-[11px]',
  lg: 'h-14 gap-3 px-8 text-[11.5px]',
};
const plain: Record<Size, string> = { sm: 'h-9 gap-1.5 px-4 text-[10.5px]', md: 'h-12 gap-2 px-6 text-[11px]', lg: 'h-14 gap-2.5 px-8 text-[11.5px]' };

interface Common {
  variant?: Variant;
  size?: Size;
  /** a slim arrow at the end that slides on hover */
  arrow?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

const base =
  'group/btn relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-[3px] font-body font-medium uppercase tracking-[0.2em] transition-[transform,background-color,border-color,color] duration-300 ease-silk active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

function Inner({ arrow, icon, children, variant = 'crimson', size = 'md' }: Common) {
  void variant;
  return (
    <>
      {icon}
      <span>{children}</span>
      {arrow && (
        <ArrowRight
          className={cn('transition-transform duration-300 ease-silk group-hover/btn:translate-x-1', size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4')}
          strokeWidth={1.5}
          aria-hidden
        />
      )}
    </>
  );
}

export const Button = forwardRef<HTMLButtonElement, Common & Omit<ComponentPropsWithoutRef<'button'>, 'children'>>(
  function Button({ variant = 'crimson', size = 'md', arrow, icon, className, children, ...rest }, ref) {
    return (
      <button ref={ref} className={cn(base, variants[variant], arrow ? sizes[size] : plain[size], className)} {...rest}>
        <Inner {...{ variant, size, arrow, icon, children }} />
      </button>
    );
  },
);

export function LinkButton({
  href,
  variant = 'crimson',
  size = 'md',
  arrow,
  icon,
  className,
  children,
  ...rest
}: Common & { href: string } & Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'children'>) {
  return (
    <Link href={href} className={cn(base, variants[variant], arrow ? sizes[size] : plain[size], className)} {...rest}>
      <Inner {...{ variant, size, arrow, icon, children }} />
    </Link>
  );
}
