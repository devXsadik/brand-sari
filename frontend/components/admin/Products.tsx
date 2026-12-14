'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EyeOff, Plus, Search } from 'lucide-react';
import { adminApi, type AdminProduct, type ProductInput } from '@/lib/admin';
import { apiErrorMessage, apiFieldErrors } from '@/lib/api';
import { cn, formatBDT, typeLabel } from '@/lib/utils';
import { toast } from '@/store/toast';
import { SilkCard } from '@/components/sections/SilkCard';
import type { Product, ProductType } from '@/types';
import { MediaField, MediaListField } from './MediaField';
import { AButton, AInput, ASelect, ATags, ATextarea, AToggle, ConfirmButton, Empty, ErrorNote, Loading, PageHeader, Panel, Table, td } from './ui';

const TYPES: ProductType[] = ['SAREE', 'LEHENGA', 'BLOUSE', 'JEWELLERY', 'ACCESSORY'];

/* ------------------------------------------------------------------- list */

export function ProductList() {
  const params = useSearchParams();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'hidden'>(params.get('stock') === 'low' ? 'low' : 'all');
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'products'], queryFn: () => adminApi.products() });

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? []).filter(
      (p) =>
        (!needle || p.name.toLowerCase().includes(needle) || p.slug.includes(needle) || (p.fabric ?? '').toLowerCase().includes(needle)) &&
        (filter === 'all' || (filter === 'low' ? p.stock <= 3 : !p.published)),
    );
  }, [data, q, filter]);

  return (
    <>
      <PageHeader
        title="Products"
        sub={data ? `${data.length} pieces · ${data.filter((p) => !p.published).length} hidden` : undefined}
        actions={
          <Link href="/admin/products/new" className="inline-flex h-10 items-center gap-2 rounded-[3px] bg-maroon px-4 text-[11px] uppercase tracking-[0.16em] text-[#f8efe2] hover:bg-maroon-deep">
            <Plus className="h-4 w-4" /> New product
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative">
          <span className="sr-only">Search products</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, slug, fabric" className="h-10 w-72 rounded-[3px] border border-ink/15 bg-white pl-9 pr-3 text-sm" />
        </label>
        <div className="flex rounded-[3px] border border-ink/15 bg-white p-0.5 text-xs" role="group" aria-label="Filter">
          {(['all', 'low', 'hidden'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn('rounded-[2px] px-3 py-1.5 capitalize', filter === f ? 'bg-ink text-white' : 'text-ink/70')}>
              {f === 'low' ? 'Low stock' : f}
            </button>
          ))}
        </div>
      </div>
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data &&
        (rows.length ? (
          <Table head={['', 'Name', 'Type', 'Category', 'Price', 'Stock', '']}>
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-ink/[0.02]">
                <td className={cn(td, 'w-14')}>
                  <img src={p.images[0]} alt="" className="h-11 w-11 rounded-[3px] bg-ink/5 object-contain" />
                </td>
                <td className={td}>
                  <Link href={`/admin/products/${p.id}`} className="font-medium text-ink hover:underline">
                    {p.name}
                  </Link>
                  <p className="text-xs text-muted">{p.fabric ?? p.slug}</p>
                </td>
                <td className={td}>{typeLabel[p.type] ?? p.type}</td>
                <td className={td}>{p.category?.name ?? '—'}</td>
                <td className={cn(td, 'tabular-nums')}>{formatBDT(p.price)}</td>
                <td className={cn(td, 'tabular-nums', p.stock === 0 ? 'font-semibold text-crimson' : p.stock <= 3 && 'text-amber-800')}>{p.stock}</td>
                <td className={cn(td, 'text-right')}>
                  {!p.published && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <EyeOff className="h-3.5 w-3.5" /> Hidden
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No products match.</Empty>
        ))}
    </>
  );
}

/* ------------------------------------------------------------------- form */

const EMPTY: ProductInput = {
  name: '',
  slug: '',
  type: 'SAREE',
  categoryId: null,
  fabric: '',
  description: '',
  price: 0,
  comparePrice: null,
  stock: 0,
  colors: [],
  cardColor: '#8c1626',
  images: [],
  cutoutImage: null,
  hangerImage: null,
  fabricTexture: null,
  tags: [],
  isBridal: false,
  published: true,
  sortOrder: 0,
};

const toInput = (p: AdminProduct): ProductInput => {
  const { id: _id, category: _c, updatedAt: _u, ...rest } = p;
  void _id;
  void _c;
  void _u;
  return rest;
};

function PreviewCard({ p, categoryName }: { p: ProductInput; categoryName?: string }) {
  const dragging = useRef(false);
  const preview: Product = {
    ...p,
    id: 'preview',
    slug: p.slug || 'preview',
    name: p.name || 'Your silk',
    fabric: p.fabric || null,
    category: categoryName ? { id: p.categoryId ?? '', name: categoryName, slug: '' } : null,
  };
  return (
    // the add button is live on the storefront; keep it inert here
    <div className="mx-auto h-[400px] w-[280px] [&_[data-add]]:pointer-events-none">
      <SilkCard product={preview} index={0} active={false} dragging={dragging} />
    </div>
  );
}

export function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: existing, isLoading, error: loadError } = useQuery({ queryKey: ['admin', 'product', id], queryFn: () => adminApi.product(id!), enabled: !!id });
  const { data: cats } = useQuery({ queryKey: ['admin', 'categories'], queryFn: () => adminApi.list('categories') });
  const [draft, setDraft] = useState<ProductInput | null>(null);
  const form = draft ?? (existing ? toInput(existing) : id ? null : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setDraft({ ...(form as ProductInput), [k]: v });

  const save = useMutation({
    mutationFn: (body: ProductInput) => adminApi.saveProduct(body, id),
    onSuccess: (p) => {
      setErrors({});
      setDraft(null);
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast({ title: id ? 'Product saved' : 'Product created', body: p.name });
      if (!id) router.replace(`/admin/products/${p.id}`);
    },
    onError: (e) => {
      setErrors(apiFieldErrors(e));
      toast({ title: 'Could not save', body: apiErrorMessage(e) });
    },
  });
  const remove = useMutation({
    mutationFn: () => adminApi.deleteProduct(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast({ title: 'Product deleted' });
      router.replace('/admin/products');
    },
    onError: (e) => toast({ title: 'Could not delete', body: apiErrorMessage(e) }),
  });

  if (id && isLoading) return <Loading />;
  if (loadError) return <ErrorNote>{apiErrorMessage(loadError)}</ErrorNote>;
  if (!form) return null;

  const categoryName = cats?.find((c) => c.id === form.categoryId)?.name as string | undefined;
  const num = (v: string) => (v === '' ? 0 : Number(v));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(form);
      }}
      noValidate
    >
      <PageHeader
        title={id ? form.name || 'Product' : 'New product'}
        sub={existing ? <Link href={`/saree/${existing.slug}`} className="hover:underline">/saree/{existing.slug}</Link> : 'Fill in the details, then save.'}
        actions={
          <>
            <Link href="/admin/products" className="px-3 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink">
              Back
            </Link>
            {id && <ConfirmButton onConfirm={() => remove.mutate()} busy={remove.isPending} />}
            <AButton type="submit" busy={save.isPending}>
              {id ? 'Save changes' : 'Create product'}
            </AButton>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <AInput label="Name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} required wrapClassName="sm:col-span-2" />
              <AInput label="Slug" value={form.slug} onChange={(e) => set('slug', e.target.value)} error={errors.slug} hint="Leave empty to make one from the name" />
              <AInput label="Fabric" value={form.fabric ?? ''} onChange={(e) => set('fabric', e.target.value)} error={errors.fabric} placeholder="Rajshahi Silk" />
              <ASelect label="Type" value={form.type} onChange={(e) => set('type', e.target.value as ProductType)}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {typeLabel[t] ?? t}
                  </option>
                ))}
              </ASelect>
              <ASelect label="Category" value={form.categoryId ?? ''} onChange={(e) => set('categoryId', e.target.value || null)} error={errors.categoryId}>
                <option value="">No category</option>
                {cats?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {String(c.name)}
                  </option>
                ))}
              </ASelect>
              <ATextarea label="Description" rows={5} value={form.description} onChange={(e) => set('description', e.target.value)} error={errors.description} wrapClassName="sm:col-span-2" />
            </div>
          </Panel>

          <Panel title="Price & stock">
            <div className="grid gap-4 sm:grid-cols-4">
              <AInput label="Price (৳)" type="number" min={0} value={form.price || ''} onChange={(e) => set('price', num(e.target.value))} error={errors.price} />
              <AInput
                label="Compare at (৳)"
                type="number"
                min={0}
                value={form.comparePrice ?? ''}
                onChange={(e) => set('comparePrice', e.target.value === '' ? null : Number(e.target.value))}
                error={errors.comparePrice}
                hint="Shows as a strike-through"
              />
              <AInput label="Stock" type="number" min={0} value={form.stock} onChange={(e) => set('stock', num(e.target.value))} error={errors.stock} />
              <AInput label="Sort order" type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', num(e.target.value))} hint="Lower shows first" />
            </div>
          </Panel>

          <Panel title="Images">
            <div className="space-y-6">
              <MediaListField label="Gallery" value={form.images} onChange={(v) => set('images', v)} error={errors.images} />
              <div className="grid gap-6 md:grid-cols-3">
                <MediaField label="Model cut-out" value={form.cutoutImage} onChange={(v) => set('cutoutImage', v)} spec="model" aspect="aspect-[2/5]" checker error={errors.cutoutImage} />
                <MediaField label="On the hanger" value={form.hangerImage} onChange={(v) => set('hangerImage', v)} spec="hanger" aspect="aspect-[3/7]" checker error={errors.hangerImage} />
                <MediaField label="Fabric texture" value={form.fabricTexture} onChange={(v) => set('fabricTexture', v)} spec="texture" error={errors.fabricTexture} />
              </div>
            </div>
          </Panel>

          <Panel title="Colours & tags">
            <div className="grid gap-4 sm:grid-cols-2">
              <ATags label="Colours" value={form.colors} onChange={(v) => set('colors', v)} hint="e.g. Red, Gold (used by shop filters)" error={errors.colors} />
              <ATags label="Tags" value={form.tags} onChange={(v) => set('tags', v)} hint="e.g. zari, checked, full-sleeve" error={errors.tags} />
            </div>
          </Panel>
        </div>

        {/* sidebar */}
        <div className="space-y-6 xl:sticky xl:top-8 xl:self-start">
          <Panel title="Visibility">
            <div className="space-y-4">
              <AToggle label="Published" hint="Hidden pieces never show in the store" checked={form.published} onChange={(v) => set('published', v)} />
              <AToggle label="Bridal" hint="Shows in the Bridal section" checked={form.isBridal} onChange={(v) => set('isBridal', v)} />
            </div>
          </Panel>
          <Panel title="Pick-a-Silk card">
            <div className="mb-4 flex items-end gap-3">
              <label className="block">
                <span className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">Card colour</span>
                <input type="color" value={form.cardColor ?? '#8c1626'} onChange={(e) => set('cardColor', e.target.value)} className="h-10 w-14 cursor-pointer rounded-[3px] border border-ink/15 bg-white p-1" />
              </label>
              <AInput label="Hex" value={form.cardColor ?? ''} onChange={(e) => set('cardColor', e.target.value || null)} error={errors.cardColor} wrapClassName="flex-1" />
            </div>
            <PreviewCard p={form} categoryName={categoryName} />
            <p className="mt-3 text-center text-xs text-muted">Live preview: tilt it with your pointer.</p>
          </Panel>
        </div>
      </div>
    </form>
  );
}
