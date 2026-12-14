import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'crimson' | 'gold' | 'ghost' | 'dark' | 'light';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  crimson: 'bg-crimson text-white shadow-[0_14px_30px_-12px_rgb(200_16_46/0.7)] hover:bg-[#b00d27]',
  gold: 'bg-gold text-maroon-deep shadow-[0_14px_30px_-12px_rgb(233_185_73/0.8)] hover:bg-[#f0c45c]',
  dark: 'bg-ink text-white hover:bg-black',
  light: 'bg-white text-ink shadow-soft hover:bg-white/90',
  ghost: 'border border-ink/15 bg-white/40 text-ink backdrop-blur hover:border-ink/30 hover:bg-white/70',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 pl-4 pr-1.5 text-[13px] gap-2',
  md: 'h-12 pl-6 pr-2 text-sm gap-3',
  lg: 'h-14 pl-7 pr-2 text-[15px] gap-4',
};
const plain: Record<Size, string> = { sm: 'h-9 gap-1.5 px-4 text-[13px]', md: 'h-12 gap-2 px-6 text-sm', lg: 'h-14 gap-2.5 px-8 text-[15px]' };

interface Common {
  variant?: Variant;
  size?: Size;
  /** round arrow chip at the end (the "Visit the Store" look) */
  arrow?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

const base =
  'group/btn relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-heading font-semibold tracking-[-0.01em] transition-[transform,background-color,box-shadow] duration-300 ease-silk active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50';

function Inner({ arrow, icon, children, variant = 'crimson', size = 'md' }: Common) {
  const chip = variant === 'crimson' ? 'bg-white/20' : variant === 'gold' ? 'bg-maroon/15' : variant === 'dark' ? 'bg-white/15' : 'bg-ink/10';
  const dim = size === 'sm' ? 'h-6 w-6' : size === 'md' ? 'h-9 w-9' : 'h-10 w-10';
  return (
    <>
      {icon}
      <span>{children}</span>
      {arrow && (
        <span className={cn('grid place-items-center rounded-full transition-transform duration-300 ease-silk group-hover/btn:rotate-45', chip, dim)}>
          <ArrowUpRight className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden />
        </span>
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
