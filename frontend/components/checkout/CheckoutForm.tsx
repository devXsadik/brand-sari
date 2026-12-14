'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Check, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { apiErrorBody, apiErrorMessage, apiFieldErrors, apiStatus, fetchers, mutations } from '@/lib/api';
import { DISTRICTS } from '@/lib/districts';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useCart, toLineInputs } from '@/store/cart';
import { useOrderKeys } from '@/store/orders';
import { useQuote } from '@/hooks/useQuote';
import { TextArea, TextField, SelectField } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { BagLines } from './BagLines';
import { OrderSummary } from './OrderSummary';
import type { PaymentMethod } from '@/types';

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, '').replace(/^\+?880/, '0'))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Enter an 11-digit mobile number, 01XXXXXXXXX'));

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  phone,
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email')]),
  address: z.string().trim().min(8, 'Add house, road and area').max(240),
  area: z.string().trim().max(80).optional(),
  district: z.string().refine((d) => (DISTRICTS as readonly string[]).includes(d), 'Choose your district'),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(['SSLCOMMERZ', 'COD']),
  saveAddress: z.boolean().optional(),
});
type Form = z.infer<typeof schema>;
type FormIn = z.input<typeof schema>;

const PAYMENTS: { id: PaymentMethod; title: string; body: string; icon: typeof CreditCard }[] = [
  { id: 'SSLCOMMERZ', title: 'Pay online', body: 'bKash, Nagad, Rocket, Visa, Mastercard and Amex — secured by SSLCommerz.', icon: CreditCard },
  { id: 'COD', title: 'Cash on delivery', body: 'Pay the courier when your silk arrives. We call to confirm first.', icon: Banknote },
];

export function CheckoutForm() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const lines = useCart((s) => s.lines);
  const remember = useOrderKeys((s) => s.remember);
  const [serverError, setServerError] = useState<string | null>(params.get('payment') === 'invalid' ? 'We could not match that payment to an order. If money left your account, call us on 01711-000000.' : null);
  const [submitting, setSubmitting] = useState<null | 'order' | 'payment'>(null);

  const addresses = useQuery({ queryKey: ['account', 'addresses'], queryFn: fetchers.addresses, enabled: !!user });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    getValues,
    formState: { errors },
  } = useForm<FormIn, unknown, Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', email: '', address: '', area: '', district: '', notes: '', paymentMethod: 'SSLCOMMERZ', saveAddress: true },
  });

  // prefill from the account once
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (!user || prefilled) return;
    const def = addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0];
    if (user && addresses.isFetched) {
      reset({
        ...getValues(),
        name: getValues('name') || def?.name || user.name,
        phone: getValues('phone') || def?.phone || user.phone || '',
        email: getValues('email') || user.email,
        address: getValues('address') || def?.line1 || '',
        area: getValues('area') || def?.area || '',
        district: getValues('district') || def?.district || '',
        saveAddress: !def,
      });
      setPrefilled(true);
    }
  }, [user, addresses.data, addresses.isFetched, prefilled, reset, getValues]);

  const district = watch('district');
  const payment = watch('paymentMethod');
  const validDistrict = (DISTRICTS as readonly string[]).includes(district) ? district : undefined;
  const quote = useQuote(lines, validDistrict);
  const blocked = !!quote.data && (quote.data.stockIssues.length > 0 || quote.data.unavailable.length > 0);

  const sortedDistricts = useMemo(() => ['Dhaka', ...DISTRICTS.filter((d) => d !== 'Dhaka')], []);

  const onSubmit = async (f: Form) => {
    if (!quote.data || blocked) return;
    setServerError(null);
    setSubmitting('order');
    try {
      const order = await mutations.placeOrder({
        customer: { name: f.name, phone: f.phone, email: f.email || undefined, address: f.address, area: f.area || undefined, district: f.district, notes: f.notes || undefined },
        items: toLineInputs(lines),
        paymentMethod: f.paymentMethod,
        expectedTotal: quote.data.total,
      });
      if (order.accessKey) remember(order.id, order.accessKey);
      if (user && f.saveAddress) {
        mutations
          .addAddress({ name: f.name, phone: f.phone, line1: f.address, area: f.area || undefined, district: f.district })
          .then(() => qc.invalidateQueries({ queryKey: ['account', 'addresses'] }))
          .catch(() => undefined);
      }
      qc.invalidateQueries({ queryKey: ['account', 'orders'] });

      if (order.paymentMethod === 'COD') {
        router.push(`/order/${order.id}?placed=1`);
        return;
      }
      setSubmitting('payment');
      try {
        const { url } = await mutations.startPayment(order.id, order.accessKey);
        useCart.getState().clear(); // the order holds the pieces now; retries happen from the order page
        window.location.assign(url);
      } catch (err) {
        // the order exists; let them retry payment from the order page
        useCart.getState().clear();
        router.push(`/order/${order.id}?payment=init-failed&msg=${encodeURIComponent(apiErrorMessage(err))}`);
      }
    } catch (err) {
      setSubmitting(null);
      const fields = apiFieldErrors(err);
      Object.entries(fields).forEach(([k, msg]) => {
        const name = k.replace(/^customer\./, '') as keyof FormIn;
        if (name in schema.shape) setError(name, { message: msg });
      });
      if (apiStatus(err) === 409) {
        await quote.refetch();
        const body = apiErrorBody(err);
        setServerError(body?.message ?? 'Something in your bag changed. Please review and try again.');
      } else if (!Object.keys(fields).length) {
        setServerError(apiErrorMessage(err));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12">
      <div className="space-y-10">
        <AnimatePresence>
          {serverError && (
            <motion.p role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-crimson/10 p-4 text-sm font-medium text-crimson">
              {serverError}
            </motion.p>
          )}
        </AnimatePresence>

        <section aria-labelledby="ck-contact">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="ck-contact" className="font-heading text-xl font-semibold">
              <span className="mr-2 font-accent italic text-crimson">i.</span>Contact
            </h2>
            {!user && (
              <Link href="/account?next=/checkout" className="text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-crimson">
                Sign in for faster checkout
              </Link>
            )}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <TextField label="Full name" autoComplete="name" error={errors.name?.message} className="sm:col-span-2" {...register('name')} />
            <TextField label="Mobile" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" error={errors.phone?.message} hint="The courier will call this number" {...register('phone')} />
            <TextField label="Email (for your receipt)" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          </div>
        </section>

        <section aria-labelledby="ck-address">
          <h2 id="ck-address" className="font-heading text-xl font-semibold">
            <span className="mr-2 font-accent italic text-crimson">ii.</span>Delivery
          </h2>
          {!!addresses.data?.length && (
            <div className="mt-4 flex flex-wrap gap-2">
              {addresses.data.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setValue('name', a.name);
                    setValue('phone', a.phone);
                    setValue('address', a.line1);
                    setValue('area', a.area ?? '');
                    setValue('district', a.district, { shouldValidate: true });
                    setValue('saveAddress', false);
                  }}
                  className="rounded-2xl border border-ink/12 bg-white px-4 py-2.5 text-left text-sm transition hover:border-crimson/40"
                >
                  <span className="font-semibold">{a.label ?? a.district}</span>
                  <span className="block max-w-[220px] truncate text-xs text-muted">{a.line1}</span>
                </button>
              ))}
            </div>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <TextField label="House, road, area" autoComplete="street-address" error={errors.address?.message} className="sm:col-span-2" {...register('address')} />
            <TextField label="Thana / area (optional)" autoComplete="address-level3" error={errors.area?.message} {...register('area')} />
            <SelectField label="District" autoComplete="address-level2" error={errors.district?.message} {...register('district')}>
              <option value="" disabled>
                Choose your district
              </option>
              {sortedDistricts.map((d) => (
                <option key={d} value={d}>
                  {d} {d === 'Dhaka' ? '— ৳80 delivery' : ''}
                </option>
              ))}
            </SelectField>
            <TextArea label="Notes for the courier (optional)" error={errors.notes?.message} className="sm:col-span-2" {...register('notes')} />
          </div>
          {user && (
            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-crimson" {...register('saveAddress')} /> Save this address to my account
            </label>
          )}
        </section>

        <section aria-labelledby="ck-pay">
          <h2 id="ck-pay" className="font-heading text-xl font-semibold">
            <span className="mr-2 font-accent italic text-crimson">iii.</span>Payment
          </h2>
          <div role="radiogroup" aria-labelledby="ck-pay" className="mt-5 grid gap-3 sm:grid-cols-2">
            {PAYMENTS.map((m) => {
              const on = payment === m.id;
              return (
                <label
                  key={m.id}
                  className={cn('relative flex cursor-pointer gap-4 rounded-card border-2 bg-white p-5 transition focus-within:ring-4 focus-within:ring-crimson/20', on ? 'border-crimson shadow-soft' : 'border-transparent shadow-sm hover:border-ink/15')}
                >
                  <input type="radio" value={m.id} className="sr-only" {...register('paymentMethod')} />
                  <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', on ? 'bg-crimson text-white' : 'bg-ink/5 text-ink')}>
                    <m.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-heading font-semibold">{m.title}</span>
                    <span className="mt-1 block text-sm text-muted">{m.body}</span>
                  </span>
                  {on && <Check className="absolute right-4 top-4 h-5 w-5 text-crimson" aria-hidden />}
                </label>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <OrderSummary quote={quote.data} loading={quote.isFetching}>
          <details className="group mt-5 rounded-2xl bg-ink/[0.03] p-3 open:pb-4">
            <summary className="cursor-pointer list-none text-sm font-semibold marker:hidden">
              <span className="group-open:hidden">Show</span>
              <span className="hidden group-open:inline">Hide</span> {lines.length} {lines.length === 1 ? 'piece' : 'pieces'}
            </summary>
            <div className="mt-3">
              <BagLines quote={quote.data} compact />
            </div>
          </details>
          {!validDistrict && <p className="mt-4 text-xs text-muted">Choose a district to see delivery.</p>}
          <Button type="submit" size="lg" className="mt-5 w-full" disabled={!!submitting || !quote.data || blocked} icon={<Lock className="h-4 w-4" aria-hidden />}>
            {submitting === 'payment'
              ? 'Opening secure payment…'
              : submitting
                ? 'Placing your order…'
                : payment === 'COD'
                  ? 'Place order'
                  : 'Continue to payment'}
          </Button>
          {blocked && <p className="mt-3 text-center text-xs text-crimson">Some pieces need attention — open the list above.</p>}
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Prices and discounts are confirmed by our server.
          </p>
        </OrderSummary>
      </aside>
    </form>
  );
}
