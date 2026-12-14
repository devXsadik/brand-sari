'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { adminApi, dateOnly, type WeaveOffer } from '@/lib/admin';
import { apiErrorMessage, apiFieldErrors } from '@/lib/api';
import { cn, formatBDT } from '@/lib/utils';
import { toast } from '@/store/toast';
import { AButton, AInput, AToggle, Empty, ErrorNote, Loading, PageHeader, Panel, Table, td } from './ui';

export function CustomerList() {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'customers', debounced], queryFn: () => adminApi.customers(debounced) });
  return (
    <>
      <PageHeader title="Customers" sub="People with an account. Guest orders are not listed here." />
      <label className="relative mb-4 block w-72">
        <span className="sr-only">Search customers</span>
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" className="h-10 w-full rounded-[3px] border border-ink/15 bg-white pl-9 pr-3 text-sm" />
      </label>
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data &&
        (data.length ? (
          <Table head={['Name', 'Email', 'Phone', 'Joined', 'Orders', 'Spent']}>
            {data.map((c) => (
              <tr key={c.id}>
                <td className={cn(td, 'font-medium')}>{c.name}</td>
                <td className={td}>
                  <a href={`mailto:${c.email}`} className="hover:underline">
                    {c.email}
                  </a>
                </td>
                <td className={td}>{c.phone ?? '—'}</td>
                <td className={cn(td, 'text-muted')}>{dateOnly.format(new Date(c.createdAt))}</td>
                <td className={cn(td, 'tabular-nums')}>{c.orders}</td>
                <td className={cn(td, 'tabular-nums')}>{formatBDT(c.spent)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No customers yet.</Empty>
        ))}
    </>
  );
}

export function BridalList() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'bridal'], queryFn: adminApi.bridal });
  const toggle = useMutation({
    mutationFn: ({ id, handled }: { id: string; handled: boolean }) => adminApi.setBridal(id, handled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
    onError: (e) => toast({ title: 'Could not update', body: apiErrorMessage(e) }),
  });
  return (
    <>
      <PageHeader title="Bridal requests" sub="Consultation requests from the Bridal section. Open ones are listed first." />
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data &&
        (data.length ? (
          <Table head={['Received', 'Name', 'Phone', 'Wedding', 'Budget', 'Message', '']}>
            {data.map((b) => (
              <tr key={b.id} className={cn(b.handled && 'opacity-55')}>
                <td className={cn(td, 'whitespace-nowrap text-muted')}>{dateOnly.format(new Date(b.createdAt))}</td>
                <td className={cn(td, 'font-medium')}>{b.name}</td>
                <td className={td}>
                  <a href={`tel:${b.phone}`} className="text-maroon hover:underline">
                    {b.phone}
                  </a>
                </td>
                <td className={cn(td, 'whitespace-nowrap')}>{b.weddingDate ? dateOnly.format(new Date(b.weddingDate)) : '—'}</td>
                <td className={td}>{b.budget ?? '—'}</td>
                <td className={cn(td, 'max-w-[260px] text-muted')}>
                  <span className="line-clamp-2">{b.message ?? '—'}</span>
                </td>
                <td className={cn(td, 'text-right')}>
                  <AButton variant={b.handled ? 'quiet' : 'ghost'} busy={toggle.isPending && toggle.variables?.id === b.id} onClick={() => toggle.mutate({ id: b.id, handled: !b.handled })}>
                    {b.handled ? 'Reopen' : 'Mark handled'}
                  </AButton>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No bridal requests yet.</Empty>
        ))}
    </>
  );
}

function WeaveForm({ offer }: { offer: WeaveOffer }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ requiredCount: offer.requiredCount, discountPercent: offer.discountPercent, active: offer.active });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: () => adminApi.saveWeave(form),
    onSuccess: () => {
      setErrors({});
      qc.invalidateQueries({ queryKey: ['admin', 'weave'] });
      toast({ title: 'Weave offer saved', body: 'The store picks it up within a minute.' });
    },
    onError: (e) => setErrors(apiFieldErrors(e)),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      noValidate
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput label="Silks in a weave" type="number" min={2} max={6} value={form.requiredCount} onChange={(e) => setForm({ ...form, requiredCount: Number(e.target.value) })} error={errors.requiredCount} hint="2 to 6 different sarees" />
        <AInput label="Discount %" type="number" min={1} max={50} value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} error={errors.discountPercent} hint="1 to 50" />
      </div>
      <AToggle label="Offer is active" hint="When off, The Weave still lets shoppers pick silks but gives no discount" checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
      <p className="text-sm text-muted">
        Checkout prices every weave on the server with these numbers: {form.requiredCount} different silks, {form.discountPercent}% off.
      </p>
      <AButton type="submit" busy={save.isPending}>
        Save offer
      </AButton>
    </form>
  );
}

export function SettingsView() {
  const weave = useQuery({ queryKey: ['admin', 'weave'], queryFn: adminApi.weave });
  const subs = useQuery({ queryKey: ['admin', 'subscribers'], queryFn: adminApi.subscribers });
  return (
    <>
      <PageHeader title="Weave & settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="The Weave offer">{weave.data ? <WeaveForm key={weave.data.id} offer={weave.data} /> : weave.error ? <ErrorNote>{apiErrorMessage(weave.error)}</ErrorNote> : <Loading />}</Panel>
        <Panel title="Letters from the loom" actions={subs.data && <span className="text-xs text-muted">{subs.data.length} subscribers</span>}>
          {subs.data ? (
            subs.data.length ? (
              <ul className="max-h-[360px] divide-y divide-ink/[0.07] overflow-y-auto text-sm">
                {subs.data.map((s) => (
                  <li key={s.id} className="flex justify-between gap-3 py-2">
                    <span className="truncate">{s.email}</span>
                    <span className="shrink-0 text-muted">{dateOnly.format(new Date(s.createdAt))}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No newsletter sign-ups yet.</Empty>
            )
          ) : (
            <Loading />
          )}
        </Panel>
      </div>
    </>
  );
}
