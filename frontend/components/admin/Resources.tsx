'use client';

/* eslint-disable @next/next/no-img-element */
import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { adminApi, type Row, type SimpleResource } from '@/lib/admin';
import { apiErrorMessage, apiFieldErrors } from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from '@/store/toast';
import { Modal } from '@/components/ui/Modal';
import { MediaField, Preview } from './MediaField';
import type { MediaSpecKey } from '@/lib/media-spec';
import { AButton, AInput, ASelect, ATextarea, AToggle, ConfirmButton, Empty, ErrorNote, Loading, PageHeader, Table, td } from './ui';

type Field =
  | { name: string; label: string; kind: 'text' | 'number' | 'textarea'; hint?: string; wide?: boolean }
  | { name: string; label: string; kind: 'toggle'; hint?: string }
  | { name: string; label: string; kind: 'select'; options: [string, string][]; hint?: string }
  | { name: string; label: string; kind: 'product'; hint?: string }
  | { name: string; label: string; kind: 'media'; accept?: string; typeField?: string; hint?: string; aspect?: string; spec?: MediaSpecKey };

interface Config {
  title: string;
  sub: string;
  noun: string;
  fields: Field[];
  defaults: Record<string, unknown>;
  columns: { head: string; cell: (r: Row) => ReactNode; className?: string }[];
}

const str = (v: unknown) => (v == null ? '' : String(v));
const thumb = (url: unknown) =>
  url ? (
    <div className="h-12 w-10 overflow-hidden rounded-[3px] bg-ink/5">
      <Preview url={String(url)} />
    </div>
  ) : null;
const on = (v: unknown) => (v ? <span className="text-emerald-800">Shown</span> : <span className="text-muted">Hidden</span>);

export const RESOURCES: Record<SimpleResource, Config> = {
  categories: {
    title: 'Categories',
    sub: 'Weaves used by shop filters and product pages.',
    noun: 'category',
    fields: [
      { name: 'name', label: 'Name', kind: 'text' },
      { name: 'slug', label: 'Slug', kind: 'text', hint: 'Empty = from the name' },
      { name: 'sortOrder', label: 'Sort order', kind: 'number' },
    ],
    defaults: { name: '', slug: '', sortOrder: 0 },
    columns: [
      { head: 'Name', cell: (r) => <span className="font-medium">{str(r.name)}</span> },
      { head: 'Slug', cell: (r) => <span className="text-muted">{str(r.slug)}</span> },
      { head: 'Products', cell: (r) => (r._count as { products: number } | undefined)?.products ?? 0 },
      { head: 'Order', cell: (r) => str(r.sortOrder) },
    ],
  },
  stories: {
    title: 'Stories',
    sub: 'The tappable stories in The Muse. Each can link to a product.',
    noun: 'story',
    fields: [
      { name: 'mediaUrl', label: 'Image or video', kind: 'media', accept: 'image/*,video/*', typeField: 'mediaType', aspect: 'aspect-[9/16]', spec: 'story' },
      { name: 'posterUrl', label: 'Video poster', kind: 'media', hint: 'Still frame shown before a video plays', aspect: 'aspect-[9/16]', spec: 'story' },
      { name: 'title', label: 'Title', kind: 'text', hint: 'e.g. Galli Sindoor' },
      { name: 'subtitle', label: 'Subtitle', kind: 'text', hint: 'e.g. Old-city lanes' },
      { name: 'fabricLabel', label: 'Fabric label', kind: 'text', hint: 'e.g. GEORGETTE SILK' },
      { name: 'mediaType', label: 'Media type', kind: 'select', options: [['IMAGE', 'Image'], ['VIDEO', 'Video']] },
      { name: 'productId', label: 'Linked product', kind: 'product' },
      { name: 'sortOrder', label: 'Sort order', kind: 'number' },
      { name: 'description', label: 'Description', kind: 'textarea', wide: true },
      { name: 'active', label: 'Shown on the site', kind: 'toggle' },
    ],
    defaults: { title: '', subtitle: '', fabricLabel: '', description: '', mediaUrl: '', mediaType: 'IMAGE', posterUrl: null, productId: null, sortOrder: 0, active: true },
    columns: [
      { head: '', cell: (r) => thumb(r.posterUrl || r.mediaUrl), className: 'w-14' },
      { head: 'Title', cell: (r) => <><span className="font-medium">{str(r.title)}</span><p className="text-xs text-muted">{str(r.subtitle)}</p></> },
      { head: 'Product', cell: (r) => (r.product as { name: string } | null)?.name ?? '—' },
      { head: 'Order', cell: (r) => str(r.sortOrder) },
      { head: 'Status', cell: (r) => on(r.active) },
    ],
  },
  muse: {
    title: 'The Muse',
    sub: 'Column 0 is the main film; columns 1 and 2 are the scrolling photo columns.',
    noun: 'media',
    fields: [
      { name: 'url', label: 'Image or video', kind: 'media', accept: 'image/*,video/*', typeField: 'type', aspect: 'aspect-[3/4]', spec: 'muse' },
      { name: 'posterUrl', label: 'Video poster', kind: 'media', aspect: 'aspect-[3/4]' },
      { name: 'type', label: 'Type', kind: 'select', options: [['IMAGE', 'Image'], ['VIDEO', 'Video']] },
      { name: 'column', label: 'Placement', kind: 'select', options: [['0', 'Main film'], ['1', 'Left column'], ['2', 'Right column']] },
      { name: 'alt', label: 'Alt text', kind: 'text', hint: 'Describe the picture for screen readers' },
      { name: 'sortOrder', label: 'Sort order', kind: 'number' },
    ],
    defaults: { type: 'IMAGE', url: '', posterUrl: null, alt: '', column: 1, sortOrder: 0 },
    columns: [
      { head: '', cell: (r) => thumb(r.posterUrl || r.url), className: 'w-14' },
      { head: 'Alt text', cell: (r) => str(r.alt) || '—' },
      { head: 'Placement', cell: (r) => ['Main film', 'Left column', 'Right column'][Number(r.column)] },
      { head: 'Type', cell: (r) => str(r.type).toLowerCase() },
      { head: 'Order', cell: (r) => str(r.sortOrder) },
    ],
  },
  marquee: {
    title: 'Announcements',
    sub: 'The line at the very top of the store, one message at a time.',
    noun: 'announcement',
    fields: [
      { name: 'label', label: 'Label', kind: 'text', hint: 'Short, e.g. PURE ZARI' },
      { name: 'text', label: 'Message', kind: 'text', wide: true },
      { name: 'sortOrder', label: 'Sort order', kind: 'number' },
    ],
    defaults: { label: '', text: '', sortOrder: 0 },
    columns: [
      { head: 'Label', cell: (r) => <span className="font-medium uppercase tracking-[0.14em] text-[12px]">{str(r.label)}</span> },
      { head: 'Message', cell: (r) => str(r.text) },
      { head: 'Order', cell: (r) => str(r.sortOrder) },
    ],
  },
  testimonials: {
    title: 'Testimonials',
    sub: 'Kind words on the home page. Use real customers’ words, with their permission.',
    noun: 'testimonial',
    fields: [
      { name: 'quote', label: 'Quote', kind: 'textarea', wide: true },
      { name: 'name', label: 'Name', kind: 'text', hint: 'First name is enough' },
      { name: 'detail', label: 'Detail', kind: 'text', hint: 'e.g. Bride · Kesar Gold, Benarasi' },
      { name: 'sortOrder', label: 'Sort order', kind: 'number' },
      { name: 'active', label: 'Shown on the site', kind: 'toggle' },
    ],
    defaults: { quote: '', name: '', detail: '', sortOrder: 0, active: true },
    columns: [
      { head: 'Quote', cell: (r) => <span className="line-clamp-2 font-serif text-[16px] italic">“{str(r.quote)}”</span> },
      { head: 'Name', cell: (r) => <><span className="font-medium">{str(r.name)}</span><p className="text-xs text-muted">{str(r.detail)}</p></> },
      { head: 'Order', cell: (r) => str(r.sortOrder) },
      { head: 'Status', cell: (r) => on(r.active) },
    ],
  },
};

function Editor({ resource, row, onClose }: { resource: SimpleResource; row: Row | null; onClose: () => void }) {
  const cfg = RESOURCES[resource];
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = { ...cfg.defaults };
    if (row) for (const k of Object.keys(cfg.defaults)) init[k] = row[k] ?? cfg.defaults[k];
    return init;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const needsProducts = cfg.fields.some((f) => f.kind === 'product');
  const { data: products } = useQuery({ queryKey: ['admin', 'products'], queryFn: () => adminApi.products(), enabled: needsProducts });
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const save = useMutation({
    mutationFn: () => adminApi.save(resource, form, row?.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', resource] });
      toast({ title: row ? 'Saved' : `New ${cfg.noun} added` });
      onClose();
    },
    onError: (e) => setErrors({ ...apiFieldErrors(e), _: apiErrorMessage(e) }),
  });
  const remove = useMutation({
    mutationFn: () => adminApi.remove(resource, row!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', resource] });
      toast({ title: 'Deleted' });
      onClose();
    },
    onError: (e) => setErrors({ _: apiErrorMessage(e) }),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      noValidate
      className="p-6 sm:p-8"
    >
      <h2 className="mb-6 font-serif text-[30px] font-medium text-ink">{row ? `Edit ${cfg.noun}` : `New ${cfg.noun}`}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {cfg.fields.map((f) => {
          const err = errors[f.name];
          switch (f.kind) {
            case 'media':
              return (
                <div key={f.name} className="sm:col-span-1">
                  <MediaField
                    label={f.label}
                    accept={f.accept}
                    hint={f.hint}
                    aspect={f.aspect}
                    spec={f.spec}
                    error={err}
                    value={(form[f.name] as string) || null}
                    onChange={(v) => set(f.name, v ?? (f.name === 'posterUrl' ? null : ''))}
                    onType={f.typeField ? (t) => set(f.typeField!, t) : undefined}
                  />
                </div>
              );
            case 'toggle':
              return (
                <div key={f.name} className="sm:col-span-2">
                  <AToggle label={f.label} hint={f.hint} checked={Boolean(form[f.name])} onChange={(v) => set(f.name, v)} />
                </div>
              );
            case 'select':
              return (
                <ASelect key={f.name} label={f.label} hint={f.hint} error={err} value={str(form[f.name])} onChange={(e) => set(f.name, f.name === 'column' ? Number(e.target.value) : e.target.value)}>
                  {f.options.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </ASelect>
              );
            case 'product':
              return (
                <ASelect key={f.name} label={f.label} hint={f.hint} error={err} value={str(form[f.name])} onChange={(e) => set(f.name, e.target.value || null)}>
                  <option value="">None</option>
                  {products?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </ASelect>
              );
            case 'textarea':
              return <ATextarea key={f.name} label={f.label} hint={f.hint} error={err} rows={4} value={str(form[f.name])} onChange={(e) => set(f.name, e.target.value)} wrapClassName="sm:col-span-2" />;
            default:
              return (
                <AInput
                  key={f.name}
                  label={f.label}
                  hint={f.hint}
                  error={err}
                  type={f.kind === 'number' ? 'number' : 'text'}
                  value={str(form[f.name])}
                  onChange={(e) => set(f.name, f.kind === 'number' ? Number(e.target.value || 0) : e.target.value)}
                  wrapClassName={cn(f.kind === 'text' && f.wide && 'sm:col-span-2')}
                />
              );
          }
        })}
      </div>
      {errors._ && <ErrorNote>{errors._}</ErrorNote>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        {row ? <ConfirmButton onConfirm={() => remove.mutate()} busy={remove.isPending} /> : <span />}
        <div className="flex gap-2">
          <AButton variant="quiet" onClick={onClose}>
            Cancel
          </AButton>
          <AButton type="submit" busy={save.isPending}>
            {row ? 'Save' : 'Add'}
          </AButton>
        </div>
      </div>
    </form>
  );
}

export function ResourceManager({ resource }: { resource: SimpleResource }) {
  const cfg = RESOURCES[resource];
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', resource], queryFn: () => adminApi.list(resource) });
  const [editing, setEditing] = useState<Row | 'new' | null>(null);

  return (
    <>
      <PageHeader
        title={cfg.title}
        sub={cfg.sub}
        actions={
          <AButton onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" /> Add {cfg.noun}
          </AButton>
        }
      />
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data &&
        (data.length ? (
          <Table head={[...cfg.columns.map((c) => c.head), '']}>
            {data.map((r) => (
              <tr key={r.id} className="cursor-pointer hover:bg-ink/[0.02]" onClick={() => setEditing(r)}>
                {cfg.columns.map((c, i) => (
                  <td key={i} className={cn(td, c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
                <td className={cn(td, 'w-12 text-right')}>
                  <button type="button" aria-label="Edit" onClick={(e) => (e.stopPropagation(), setEditing(r))} className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-ink/5 hover:text-ink">
                    <Pencil className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>Nothing here yet.</Empty>
        ))}
      <Modal open={editing !== null} onClose={() => setEditing(null)} label={cfg.title} className="sm:max-w-[720px] sm:rounded-[8px]">
        {editing !== null && <Editor key={editing === 'new' ? 'new' : editing.id} resource={resource} row={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
