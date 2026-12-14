'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarHeart, Check, LoaderCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiErrorMessage, mutations } from '@/lib/api';
import { cn } from '@/lib/utils';

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

// mirrors backend/src/validators/lead.validator.ts
const schema = z.object({
  name: z.string().trim().min(2, 'Please tell us your name').max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, '').replace(/^\+?880/, '0'))
    .pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Use an 11-digit mobile number, 01XXXXXXXXX')),
  weddingDate: z
    .string()
    .optional()
    .refine((v) => !v || v >= today(), 'Pick a date from today onward'),
  budget: z.enum(['', 'UNDER_50K', '50K_1L', '1L_2L', 'ABOVE_2L']).optional(),
});
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

const BUDGETS = [
  ['UNDER_50K', 'Under ৳50,000'],
  ['50K_1L', '৳50,000 – ৳1,00,000'],
  ['1L_2L', '৳1,00,000 – ৳2,00,000'],
  ['ABOVE_2L', 'Above ৳2,00,000'],
] as const;

const field =
  'peer h-14 w-full rounded-2xl border border-white/15 bg-white/[0.06] px-4 pt-4 text-[15px] text-white outline-none transition placeholder:text-transparent focus:border-gold/70 focus:bg-white/[0.09] aria-[invalid=true]:border-[#ff7a8a]';
const label =
  'pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-white/55 transition-all peer-focus:top-4 peer-focus:text-[11px] peer-focus:text-gold peer-[:not(:placeholder-shown)]:top-4 peer-[:not(:placeholder-shown)]:text-[11px]';

export function BridalForm() {
  const [done, setDone] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(schema), defaultValues: { budget: '' } });

  const onSubmit = async (v: FormOut) => {
    setServerError(null);
    try {
      const res = await mutations.bridalRequest({
        name: v.name,
        phone: v.phone,
        weddingDate: v.weddingDate || undefined,
        budget: v.budget || undefined,
      });
      setDone(res.message);
      reset();
    } catch (e) {
      setServerError(apiErrorMessage(e));
    }
  };

  return (
    <div className="mt-20 grid gap-10 rounded-[32px] border border-gold/20 bg-black/20 p-6 backdrop-blur-sm sm:p-10 lg:mt-28 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
      <div>
        <p className="font-accent text-lg italic text-gold">By appointment</p>
        <h3 className="mt-2 font-heading text-3xl font-semibold sm:text-4xl">Book a bridal consultation</h3>
        <ul className="mt-6 space-y-3 text-[15px] text-white/70">
          {['A private fitting room in our Dhanmondi salon', 'Drapes for the holud, the wedding and the bou-bhat', 'Blouse tailoring and a keepsake box, included'].map((t) => (
            <li key={t} className="flex gap-3">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-8 flex items-center gap-2 text-sm text-white/55">
          <Phone className="h-4 w-4 text-gold" aria-hidden /> Or call the bridal desk: 01711-000000
        </p>
      </div>

      <div className="relative">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-full min-h-[300px] flex-col items-center justify-center gap-4 text-center"
              role="status"
            >
              <span className="grid h-16 w-16 place-items-center rounded-full bg-gold text-maroon-deep">
                <Check className="h-8 w-8" strokeWidth={2.5} />
              </span>
              <p className="font-heading text-2xl font-semibold">Request received</p>
              <p className="max-w-xs text-white/70">{done}</p>
              <button onClick={() => setDone(null)} className="mt-2 text-sm text-gold underline-offset-4 hover:underline">
                Book another
              </button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={handleSubmit(onSubmit)} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-4 sm:grid-cols-2">
              <Field error={errors.name?.message} className="sm:col-span-2">
                <input id="b-name" placeholder="Name" autoComplete="name" aria-invalid={!!errors.name} className={field} {...register('name')} />
                <label htmlFor="b-name" className={label}>Your name</label>
              </Field>
              <Field error={errors.phone?.message}>
                <input id="b-phone" placeholder="01XXXXXXXXX" inputMode="tel" autoComplete="tel" aria-invalid={!!errors.phone} className={field} {...register('phone')} />
                <label htmlFor="b-phone" className={label}>Mobile (01XXXXXXXXX)</label>
              </Field>
              <Field error={errors.weddingDate?.message}>
                <input
                  id="b-date"
                  type="date"
                  min={today()}
                  placeholder="date"
                  aria-invalid={!!errors.weddingDate}
                  className={cn(field, '[color-scheme:dark]')}
                  {...register('weddingDate')}
                />
                <label htmlFor="b-date" className={cn(label, '!top-4 !text-[11px]')}>
                  <CalendarHeart className="mr-1 inline h-3 w-3" aria-hidden />
                  Wedding date
                </label>
              </Field>
              <Field className="sm:col-span-2">
                <select id="b-budget" aria-label="Budget" className={cn(field, 'appearance-none [&>option]:text-ink')} {...register('budget')}>
                  <option value="">No budget in mind yet</option>
                  {BUDGETS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
                <label htmlFor="b-budget" className={cn(label, '!top-4 !text-[11px]')}>Budget</label>
              </Field>

              {serverError && (
                <p role="alert" className="text-sm text-[#ff9aa6] sm:col-span-2">
                  {serverError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-14 items-center justify-center gap-2 rounded-full bg-gold font-heading text-[15px] font-semibold text-maroon-deep shadow-[0_18px_40px_-14px_rgba(233,185,73,.8)] transition hover:bg-[#f0c45c] active:scale-[0.98] disabled:opacity-60 sm:col-span-2"
              >
                {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Request a consultation
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Field({ children, error, className }: { children: React.ReactNode; error?: string; className?: string }) {
  return (
    <div className={className}>
      <div className="relative">{children}</div>
      {error && <p className="mt-1.5 pl-1 text-xs text-[#ff9aa6]">{error}</p>}
    </div>
  );
}
