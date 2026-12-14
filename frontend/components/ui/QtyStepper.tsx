import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function QtyStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  size = 'md',
  label = 'Quantity',
  className,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
}) {
  const btn = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  return (
    <div role="group" aria-label={label} className={cn('inline-flex items-center rounded-full bg-ink/5', className)}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} className={cn('grid place-items-center rounded-full transition hover:bg-ink/10 disabled:opacity-30', btn)} aria-label="Decrease quantity">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <output aria-live="polite" className={cn('text-center font-heading font-semibold tabular-nums', size === 'sm' ? 'w-6 text-sm' : 'w-8')}>
        {value}
      </output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} className={cn('grid place-items-center rounded-full transition hover:bg-ink/10 disabled:opacity-30', btn)} aria-label="Increase quantity">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
