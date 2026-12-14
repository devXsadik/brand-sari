'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronRight, LoaderCircle, MapPin, Package, Plus, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { apiErrorMessage, fetchers, mutations } from '@/lib/api';
import { DISTRICTS } from '@/lib/districts';
import { cn, formatBDT } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import { TextField, SelectField } from '@/components/ui/Field';
import { Button, LinkButton } from '@/components/ui/Button';
import { Media } from '@/components/ui/Media';
import type { OrderStatus, User } from '@/types';

const STATUS_TONE: Record<OrderStatus, string> = {
  PENDING: 'bg-gold/20 text-maroon',
  CONFIRMED: 'bg-[#1f4fa8]/10 text-[#1f4fa8]',
  SHIPPED: 'bg-[#7a3fb0]/10 text-[#5b2c86]',
  DELIVERED: 'bg-[#1f7a4a]/10 text-[#155c37]',
  CANCELLED: 'bg-ink/10 text-muted',
};
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function OrdersSection() {
  const q = useQuery({ queryKey: ['account', 'orders'], queryFn: fetchers.myOrders });
  if (q.isLoading) return <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-crimson" aria-label="Loading orders" />;
  if (!q.data?.length)
    return (
      <div className="rounded-card-lg border border-dashed border-ink/15 p-10 text-center">
        <Package className="mx-auto h-10 w-10 text-ink/20" aria-hidden />
        <p className="mt-3 font-heading text-lg font-semibold">No orders yet</p>
        <LinkButton href="/shop" arrow className="mt-5">
          Visit the store
        </LinkButton>
      </div>
    );
  return (
    <ul className="space-y-3">
      {q.data.map((o) => (
        <li key={o.id}>
          <Link href={`/order/${o.id}`} className="group flex items-center gap-4 rounded-card bg-white p-4 shadow-sm transition hover:shadow-soft">
            <div className="flex -space-x-4">
              {o.items.slice(0, 3).map((it) => (
                <span key={`${it.productId}${it.bundleId}`} className="relative h-14 w-12 overflow-hidden rounded-xl bg-[#efe9e2] ring-2 ring-white">
                  {it.image && <Media src={it.image} alt="" fill sizes="48px" className="object-cover" />}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm font-semibold tracking-wider">{o.orderNo}</p>
              <p className="text-sm text-muted">
                {dateFmt.format(new Date(o.createdAt))} · {pieceCount(o.items)} {pieceCount(o.items) === 1 ? 'piece' : 'pieces'}
              </p>
            </div>
            <div className="hidden text-right sm:block">
              <span className={cn('inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider', STATUS_TONE[o.status])}>{o.status.toLowerCase()}</span>
              {o.paymentMethod === 'SSLCOMMERZ' && o.paymentStatus !== 'PAID' && o.status !== 'CANCELLED' && <p className="mt-1 text-xs font-medium text-crimson">Awaiting payment</p>}
            </div>
            <span className="font-heading font-semibold tabular-nums">{formatBDT(o.total)}</span>
            <ChevronRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, '').replace(/^\+?880/, '0'))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Enter an 11-digit mobile number'));
const addressSchema = z.object({
  label: z.string().trim().max(30).optional(),
  name: z.string().trim().min(2, 'Enter a name').max(80),
  phone,
  line1: z.string().trim().min(5, 'Add house, road and area').max(200),
  area: z.string().trim().max(80).optional(),
  district: z.string().refine((d) => (DISTRICTS as readonly string[]).includes(d), 'Choose a district'),
});
type AddressForm = z.infer<typeof addressSchema>;

export function AddressesSection({ user }: { user: User }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['account', 'addresses'], queryFn: fetchers.addresses });
  const [adding, setAdding] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['account', 'addresses'] });
  const setDefault = useMutation({ mutationFn: (id: string) => mutations.updateAddress(id, { isDefault: true }), onSuccess: refresh });
  const del = useMutation({ mutationFn: (id: string) => mutations.deleteAddress(id), onSuccess: refresh });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof addressSchema>, unknown, AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: { name: user.name, phone: user.phone ?? '', district: '', label: '', line1: '', area: '' },
  });
  const onSubmit = async (v: AddressForm) => {
    try {
      await mutations.addAddress({ ...v, label: v.label || undefined, area: v.area || undefined });
      toast({ title: 'Address saved' });
      reset();
      setAdding(false);
      refresh();
    } catch (err) {
      toast({ title: 'Could not save the address', body: apiErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-4">
      {q.isLoading && <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-crimson" aria-label="Loading addresses" />}
      <ul className="grid gap-3 sm:grid-cols-2">
        {q.data?.map((a) => (
          <li key={a.id} className={cn('relative rounded-card bg-white p-5 shadow-sm', a.isDefault && 'ring-2 ring-gold')}>
            <p className="flex items-center gap-2 font-heading font-semibold">
              <MapPin className="h-4 w-4 text-crimson" aria-hidden /> {a.label || a.district}
              {a.isDefault && <span className="rounded-full bg-gold/25 px-2 py-0.5 text-[10px] uppercase tracking-wider text-maroon">Default</span>}
            </p>
            <p className="mt-2 text-sm">{a.name} · {a.phone}</p>
            <p className="text-sm text-muted">
              {a.line1}
              {a.area ? `, ${a.area}` : ''}, {a.district}
            </p>
            <div className="mt-4 flex gap-4 text-xs font-semibold">
              {!a.isDefault && (
                <button type="button" onClick={() => setDefault.mutate(a.id)} className="inline-flex items-center gap-1 hover:text-crimson">
                  <Star className="h-3.5 w-3.5" aria-hidden /> Make default
                </button>
              )}
              <button type="button" onClick={() => del.mutate(a.id)} className="inline-flex items-center gap-1 text-muted hover:text-crimson">
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {adding ? (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 rounded-card bg-white p-5 shadow-sm sm:grid-cols-2">
          <TextField label="Label (Home, Office…)" {...register('label')} error={errors.label?.message} />
          <TextField label="Recipient name" autoComplete="name" {...register('name')} error={errors.name?.message} />
          <TextField label="Mobile" inputMode="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
          <SelectField label="District" {...register('district')} error={errors.district?.message}>
            <option value="" disabled>
              Choose a district
            </option>
            {DISTRICTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </SelectField>
          <TextField label="House, road, area" className="sm:col-span-2" autoComplete="street-address" {...register('line1')} error={errors.line1?.message} />
          <TextField label="Thana / area (optional)" {...register('area')} error={errors.area?.message} />
          <div className="flex items-center gap-3 sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              Save address
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="ghost" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={() => setAdding(true)}>
          Add an address
        </Button>
      )}
    </div>
  );
}

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  phone: z.union([z.literal(''), phone]),
});

export function ProfileSection({ user }: { user: User }) {
  const setUser = useAuth((s) => s.setUser);
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty }, reset } = useForm<z.input<typeof profileSchema>, unknown, z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, phone: user.phone ?? '' },
  });
  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (v) => {
        try {
          const u = await mutations.updateProfile({ name: v.name, phone: v.phone || null });
          setUser(u);
          reset({ name: u.name, phone: u.phone ?? '' });
          toast({ title: 'Profile saved' });
        } catch (err) {
          toast({ title: 'Could not save', body: apiErrorMessage(err) });
        }
      })}
      className="grid max-w-xl gap-4 rounded-card bg-white p-6 shadow-sm"
    >
      <TextField label="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} />
      <TextField label="Mobile" inputMode="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
      <TextField label="Email" value={user.email} disabled readOnly hint="Write to us to change your sign-in email" />
      <Button type="submit" disabled={isSubmitting || !isDirty} className="justify-self-start">
        Save changes
      </Button>
    </form>
  );
}

const pieceCount = (items: { quantity: number }[]) => items.reduce((n, i) => n + i.quantity, 0);
