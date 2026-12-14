'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, GripVertical, Plus, Search, X } from 'lucide-react';
import { adminApi, type AdminLook, type AdminProduct, type LookInput } from '@/lib/admin';
import { apiErrorMessage, apiFieldErrors } from '@/lib/api';
import { formatBDT, typeLabel } from '@/lib/utils';
import { toast } from '@/store/toast';
import { MediaField } from './MediaField';
import { AButton, AInput, ATextarea, ConfirmButton, Empty, ErrorNote, Loading, PageHeader, Panel } from './ui';

export function LookList() {
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'looks'], queryFn: adminApi.looks });
  return (
    <>
      <PageHeader
        title="Looks"
        sub="Styled outfits for Try the Look and the look pages."
        actions={
          <Link href="/admin/looks/new" className="inline-flex h-10 items-center gap-2 rounded-[3px] bg-maroon px-4 text-[11px] uppercase tracking-[0.16em] text-[#f8efe2] hover:bg-maroon-deep">
            <Plus className="h-4 w-4" /> New look
          </Link>
        }
      />
      {isLoading && <Loading />}
      {error && <ErrorNote>{apiErrorMessage(error)}</ErrorNote>}
      {data && !data.length && <Empty>No looks yet.</Empty>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data?.map((l) => (
          <Link key={l.id} href={`/admin/looks/${l.id}`} className="group overflow-hidden rounded-[6px] border border-ink/10 bg-[#fffdf9] transition hover:border-ink/30">
            <div className="relative h-56 bg-[radial-gradient(90%_70%_at_50%_20%,#8e1a2a,#3a060e)]">
              <img src={l.modelImage} alt="" className="absolute inset-0 h-full w-full object-contain object-bottom" />
            </div>
            <div className="p-4">
              <p className="font-serif text-[20px] font-medium text-ink">{l.name}</p>
              <p className="text-xs text-muted">
                {l.items.length} pieces · {formatBDT(l.items.reduce((n, i) => n + i.product.price, 0))}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

type Piece = AdminLook['items'][number]['product'];

function PieceRow({ piece, onRemove, onMove, first, last }: { piece: Piece; onRemove: () => void; onMove: (dir: -1 | 1) => void; first: boolean; last: boolean }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={piece} dragListener={false} dragControls={controls} className="flex items-center gap-3 rounded-[4px] border border-ink/10 bg-white p-2 pr-3">
      <button
        type="button"
        aria-label={`Drag ${piece.name} to reorder`}
        onPointerDown={(e) => controls.start(e)}
        className="grid h-9 w-7 cursor-grab touch-none place-items-center text-ink/40 active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <img src={piece.images[0]} alt="" className="h-11 w-11 rounded-[3px] bg-ink/5 object-contain" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{piece.name}</p>
        <p className="text-xs text-muted">
          {typeLabel[piece.type] ?? piece.type} · {formatBDT(piece.price)} {piece.stock === 0 && <span className="text-crimson">· sold out</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <button type="button" disabled={first} onClick={() => onMove(-1)} aria-label={`Move ${piece.name} up`} className="grid h-5 w-7 place-items-center text-ink/50 hover:text-ink disabled:opacity-25">
          <ChevronUp className="h-4 w-4" />
        </button>
        <button type="button" disabled={last} onClick={() => onMove(1)} aria-label={`Move ${piece.name} down`} className="grid h-5 w-7 place-items-center text-ink/50 hover:text-ink disabled:opacity-25">
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
      <button type="button" onClick={onRemove} aria-label={`Remove ${piece.name}`} className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-ink/5 hover:text-crimson">
        <X className="h-4 w-4" />
      </button>
    </Reorder.Item>
  );
}

function Picker({ products, chosen, onAdd }: { products: AdminProduct[]; chosen: Set<string>; onAdd: (p: AdminProduct) => void }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return products.filter((p) => !chosen.has(p.id) && (!n || p.name.toLowerCase().includes(n) || (typeLabel[p.type] ?? '').toLowerCase().includes(n))).slice(0, 40);
  }, [products, chosen, q]);
  return (
    <div>
      <label className="relative mb-3 block">
        <span className="sr-only">Find a piece</span>
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a saree, blouse, necklace…" className="h-10 w-full rounded-[3px] border border-ink/15 bg-white pl-9 pr-3 text-sm" />
      </label>
      <ul className="max-h-[420px] space-y-1 overflow-y-auto pr-1">
        {list.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onAdd(p)} className="flex w-full items-center gap-3 rounded-[4px] p-1.5 text-left hover:bg-ink/[0.04]">
              <img src={p.images[0]} alt="" className="h-9 w-9 rounded-[3px] bg-ink/5 object-contain" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink">{p.name}</span>
                <span className="text-xs text-muted">
                  {typeLabel[p.type] ?? p.type} · {formatBDT(p.price)}
                  {!p.published && ' · hidden'}
                </span>
              </span>
              <Plus className="h-4 w-4 text-maroon" aria-label="Add" />
            </button>
          </li>
        ))}
        {!list.length && <li className="py-6 text-center text-sm text-muted">Nothing to add.</li>}
      </ul>
    </div>
  );
}

export function LookForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: look, isLoading, error } = useQuery({ queryKey: ['admin', 'look', id], queryFn: () => adminApi.look(id!), enabled: !!id });
  const { data: products } = useQuery({ queryKey: ['admin', 'products'], queryFn: () => adminApi.products() });
  const [draft, setDraft] = useState<{ fields: Omit<LookInput, 'productIds'>; pieces: Piece[] } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const base = look
    ? { fields: { name: look.name, slug: look.slug, modelImage: look.modelImage, description: look.description, sortOrder: look.sortOrder }, pieces: look.items.map((i) => i.product) }
    : id
      ? null
      : { fields: { name: '', slug: '', modelImage: '', description: '', sortOrder: 0 }, pieces: [] as Piece[] };
  const state = draft ?? base;

  const save = useMutation({
    mutationFn: () => adminApi.saveLook({ ...state!.fields, productIds: state!.pieces.map((p) => p.id) }, id),
    onSuccess: (l) => {
      setDraft(null);
      setErrors({});
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast({ title: id ? 'Look saved' : 'Look created', body: l.name });
      if (!id) router.replace(`/admin/looks/${l.id}`);
    },
    onError: (e) => {
      setErrors(apiFieldErrors(e));
      toast({ title: 'Could not save', body: apiErrorMessage(e) });
    },
  });
  const remove = useMutation({
    mutationFn: () => adminApi.deleteLook(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      router.replace('/admin/looks');
    },
  });

  if (id && isLoading) return <Loading />;
  if (error) return <ErrorNote>{apiErrorMessage(error)}</ErrorNote>;
  if (!state) return null;

  const setFields = (patch: Partial<LookInput>) => setDraft({ ...state, fields: { ...state.fields, ...patch } });
  const setPieces = (pieces: Piece[]) => setDraft({ ...state, pieces });
  const total = state.pieces.reduce((n, p) => n + p.price, 0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      noValidate
    >
      <PageHeader
        title={id ? state.fields.name || 'Look' : 'New look'}
        sub={look ? <Link href={`/look/${look.slug}`} className="hover:underline">/look/{look.slug}</Link> : undefined}
        actions={
          <>
            <Link href="/admin/looks" className="px-3 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink">
              Back
            </Link>
            {id && <ConfirmButton onConfirm={() => remove.mutate()} busy={remove.isPending} />}
            <AButton type="submit" busy={save.isPending}>
              {id ? 'Save changes' : 'Create look'}
            </AButton>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Panel title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <AInput label="Name" value={state.fields.name} onChange={(e) => setFields({ name: e.target.value })} error={errors.name} wrapClassName="sm:col-span-2" />
              <AInput label="Slug" value={state.fields.slug} onChange={(e) => setFields({ slug: e.target.value })} error={errors.slug} hint="Empty = from the name" />
              <AInput label="Sort order" type="number" value={state.fields.sortOrder} onChange={(e) => setFields({ sortOrder: Number(e.target.value || 0) })} />
              <ATextarea label="Description" rows={3} value={state.fields.description ?? ''} onChange={(e) => setFields({ description: e.target.value })} wrapClassName="sm:col-span-2" />
            </div>
          </Panel>
          <Panel title="Model image">
            <MediaField label="Full-body model" value={state.fields.modelImage || null} onChange={(v) => setFields({ modelImage: v ?? '' })} spec="model" aspect="aspect-[2/5]" checker error={errors.modelImage} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Pieces in this look" actions={<span className="text-xs text-muted">{state.pieces.length} · {formatBDT(total)}</span>}>
            {state.pieces.length ? (
              <Reorder.Group axis="y" values={state.pieces} onReorder={setPieces} className="space-y-2">
                {state.pieces.map((p, i) => (
                  <PieceRow
                    key={p.id}
                    piece={p}
                    first={i === 0}
                    last={i === state.pieces.length - 1}
                    onRemove={() => setPieces(state.pieces.filter((x) => x.id !== p.id))}
                    onMove={(dir) => {
                      const next = [...state.pieces];
                      [next[i], next[i + dir]] = [next[i + dir], next[i]];
                      setPieces(next);
                    }}
                  />
                ))}
              </Reorder.Group>
            ) : (
              <Empty>Add pieces from the list below. Start with the saree.</Empty>
            )}
            {errors.productIds && <p className="mt-2 text-xs text-crimson">{errors.productIds}</p>}
            <p className="mt-3 text-xs text-muted">Drag the handle or use the arrows to reorder. The order here is the order shoppers see.</p>
          </Panel>
          <Panel title="Add a piece">
            {products ? (
              <Picker
                products={products}
                chosen={new Set(state.pieces.map((p) => p.id))}
                onAdd={(p) => setPieces([...state.pieces, { id: p.id, name: p.name, slug: p.slug, type: p.type, price: p.price, images: p.images, stock: p.stock }])}
              />
            ) : (
              <Loading />
            )}
          </Panel>
        </div>
      </div>
    </form>
  );
}
