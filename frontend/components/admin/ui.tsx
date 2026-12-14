'use client';

import { forwardRef, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { OrderStatus, PaymentStatus } from '@/types';

/* ------------------------------------------------------------------ layout */

export function PageHeader({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-[40px] font-medium leading-none text-ink">{title}</h1>
        {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-[6px] border border-ink/10 bg-[#fffdf9]', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3.5">
          {title && <h2 className="font-serif text-[20px] font-medium text-ink">{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[4px] border border-dashed border-ink/15 px-4 py-10 text-center text-sm text-muted">{children}</p>;
}

export function Loading() {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-muted" role="status">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading…
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-[4px] border border-crimson/25 bg-crimson/5 px-4 py-3 text-sm text-crimson">
      {children}
    </p>
  );
}

/* ----------------------------------------------------------------- buttons */

type BtnVariant = 'primary' | 'ghost' | 'danger' | 'quiet';
const btn: Record<BtnVariant, string> = {
  primary: 'bg-maroon text-[#f8efe2] hover:bg-maroon-deep',
  ghost: 'border border-ink/20 text-ink hover:border-ink/50 bg-transparent',
  danger: 'border border-crimson/30 text-crimson hover:bg-crimson hover:text-white',
  quiet: 'text-ink/70 hover:bg-ink/5 hover:text-ink',
};

export const AButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'> & { variant?: BtnVariant; busy?: boolean }>(function AButton(
  { variant = 'primary', busy, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || busy}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[3px] px-4 text-[11px] font-medium uppercase tracking-[0.16em] transition disabled:pointer-events-none disabled:opacity-50',
        btn[variant],
        className,
      )}
      {...rest}
    >
      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
});

/** Two-step delete: the first click arms it, the second (within 4 s) confirms. No browser dialogs. */
export function ConfirmButton({ onConfirm, label = 'Delete', busy, className }: { onConfirm: () => void; label?: string; busy?: boolean; className?: string }) {
  const [armed, setArmed] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <AButton
      variant="danger"
      busy={busy}
      className={className}
      onClick={() => {
        if (armed) {
          clearTimeout(t.current);
          setArmed(false);
          onConfirm();
          return;
        }
        setArmed(true);
        t.current = setTimeout(() => setArmed(false), 4000);
      }}
    >
      {armed ? 'Click again to confirm' : label}
    </AButton>
  );
}

/* ------------------------------------------------------------------ fields */

const input =
  'block w-full rounded-[3px] border border-ink/15 bg-white px-3 py-2.5 text-[14px] text-ink outline-none transition focus:border-maroon/60 focus:ring-2 focus:ring-maroon/10 aria-[invalid=true]:border-crimson disabled:bg-ink/5';

function FieldWrap({ id, label, error, hint, children, className }: { id: string; label: string; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-crimson">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

type Common = { label: string; error?: string; hint?: ReactNode; wrapClassName?: string };

export const AInput = forwardRef<HTMLInputElement, Common & ComponentPropsWithoutRef<'input'>>(function AInput({ label, error, hint, wrapClassName, className, id: idp, ...rest }, ref) {
  const auto = useId();
  const id = idp ?? auto;
  return (
    <FieldWrap id={id} label={label} error={error} hint={hint} className={wrapClassName}>
      <input ref={ref} id={id} aria-invalid={!!error} className={cn(input, className)} {...rest} />
    </FieldWrap>
  );
});

export const ATextarea = forwardRef<HTMLTextAreaElement, Common & ComponentPropsWithoutRef<'textarea'>>(function ATextarea(
  { label, error, hint, wrapClassName, className, id: idp, rows = 4, ...rest },
  ref,
) {
  const auto = useId();
  const id = idp ?? auto;
  return (
    <FieldWrap id={id} label={label} error={error} hint={hint} className={wrapClassName}>
      <textarea ref={ref} id={id} rows={rows} aria-invalid={!!error} className={cn(input, 'resize-y leading-relaxed', className)} {...rest} />
    </FieldWrap>
  );
});

export const ASelect = forwardRef<HTMLSelectElement, Common & ComponentPropsWithoutRef<'select'>>(function ASelect(
  { label, error, hint, wrapClassName, className, id: idp, children, ...rest },
  ref,
) {
  const auto = useId();
  const id = idp ?? auto;
  return (
    <FieldWrap id={id} label={label} error={error} hint={hint} className={wrapClassName}>
      <div className="relative">
        <select ref={ref} id={id} aria-invalid={!!error} className={cn(input, 'appearance-none pr-9', className)} {...rest}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    </FieldWrap>
  );
});

export function AToggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-maroon' : 'bg-ink/20')}
      >
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
      <label htmlFor={id} className="cursor-pointer select-none text-sm text-ink">
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </label>
    </div>
  );
}

/** Comma-separated text ↔ string[] */
export function ATags({ label, value, onChange, hint, error }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string; error?: string }) {
  const [text, setText] = useState(value.join(', '));
  useEffect(() => setText(value.join(', ')), [value]);
  return (
    <AInput
      label={label}
      hint={hint ?? 'Separate with commas'}
      error={error}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() =>
        onChange(
          text
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        )
      }
    />
  );
}

/* ------------------------------------------------------------------ status */

const STATUS_TONE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-sky-100 text-sky-900',
  SHIPPED: 'bg-indigo-100 text-indigo-900',
  DELIVERED: 'bg-emerald-100 text-emerald-900',
  CANCELLED: 'bg-ink/10 text-ink/60',
  PAID: 'bg-emerald-100 text-emerald-900',
  UNPAID: 'bg-amber-100 text-amber-900',
  FAILED: 'bg-crimson/10 text-crimson',
  REFUNDED: 'bg-ink/10 text-ink/60',
};

export function StatusPill({ value }: { value: OrderStatus | PaymentStatus | string }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em]', STATUS_TONE[value] ?? 'bg-ink/10 text-ink')}>
      {value.toLowerCase()}
    </span>
  );
}

/* ------------------------------------------------------------------ tables */

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[6px] border border-ink/10 bg-[#fffdf9]">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-ink/10 text-[10.5px] uppercase tracking-[0.14em] text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/[0.07]">{children}</tbody>
      </table>
    </div>
  );
}
export const td = 'px-4 py-3 align-middle';
