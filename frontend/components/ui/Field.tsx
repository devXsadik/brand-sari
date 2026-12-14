import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const control =
  'peer block w-full rounded-2xl border border-ink/12 bg-white px-4 pb-2.5 pt-6 text-[15px] text-ink outline-none transition placeholder:text-transparent focus:border-crimson/50 focus:ring-4 focus:ring-crimson/10 aria-[invalid=true]:border-crimson/60 disabled:bg-ink/5';
const floating =
  'pointer-events-none absolute left-4 top-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-[14px] peer-placeholder-shown:font-normal peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-focus:top-1.5 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-crimson';

interface Base {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
}

function Wrap({ id, error, hint, className, children }: { id: string; error?: string; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={cn('relative', className)}>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 px-1 text-xs font-medium text-crimson">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 px-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const TextField = forwardRef<HTMLInputElement, Base & Omit<ComponentPropsWithoutRef<'input'>, 'className'>>(function TextField(
  { label, error, hint, className, id: idProp, ...rest },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Wrap id={id} error={error} hint={hint} className={className}>
      <input ref={ref} id={id} placeholder=" " aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={control} {...rest} />
      <label htmlFor={id} className={floating}>
        {label}
      </label>
    </Wrap>
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, Base & Omit<ComponentPropsWithoutRef<'textarea'>, 'className'>>(function TextArea(
  { label, error, hint, className, id: idProp, ...rest },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Wrap id={id} error={error} hint={hint} className={className}>
      <textarea ref={ref} id={id} placeholder=" " rows={3} aria-invalid={!!error} className={cn(control, 'resize-none')} {...rest} />
      <label htmlFor={id} className={floating}>
        {label}
      </label>
    </Wrap>
  );
});

export const SelectField = forwardRef<HTMLSelectElement, Base & Omit<ComponentPropsWithoutRef<'select'>, 'className'>>(function SelectField(
  { label, error, hint, className, id: idProp, children, ...rest },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Wrap id={id} error={error} hint={hint} className={className}>
      <select ref={ref} id={id} aria-invalid={!!error} className={cn(control, 'appearance-none pr-10')} {...rest}>
        {children}
      </select>
      <label htmlFor={id} className="pointer-events-none absolute left-4 top-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
      </label>
      <ChevronDown className="pointer-events-none absolute right-4 top-[22px] h-4 w-4 text-muted" aria-hidden />
    </Wrap>
  );
});
