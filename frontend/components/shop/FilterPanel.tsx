'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ShopFilters } from '@/types';
import { COLOR_HEX, colorLabel, type ShopState } from '@/lib/shop';
import { cn, typeLabel } from '@/lib/utils';
import { PriceRange } from './PriceRange';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-ink/10 py-5 first:pt-0 last:border-0">
      <legend className="mb-3 font-heading text-xs font-semibold uppercase tracking-[0.2em] text-muted">{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition',
        active ? 'border-maroon bg-maroon text-white' : 'border-ink/12 bg-white/70 hover:border-ink/30',
      )}
    >
      {children}
      {count !== undefined && <span className={cn('text-[11px] tabular-nums', active ? 'text-gold' : 'text-muted')}>{count}</span>}
    </button>
  );
}

export function FilterPanel({
  filters,
  state,
  onChange,
}: {
  filters: ShopFilters | undefined;
  state: ShopState;
  onChange: (patch: Partial<ShopState>) => void;
}) {
  if (!filters) {
    return (
      <div className="space-y-4" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
    );
  }
  const toggle = <K extends keyof ShopState>(k: K, v: ShopState[K]) => onChange({ [k]: state[k] === v ? undefined : v } as Partial<ShopState>);
  const lo = Math.floor(filters.price.min / 1000) * 1000;
  const hi = Math.ceil(filters.price.max / 1000) * 1000;

  return (
    <div>
      <Group title="Collection">
        <div className="flex flex-wrap gap-2">
          {filters.categories.map((c) => (
            <Chip key={c.slug} active={state.category === c.slug} onClick={() => toggle('category', c.slug)} count={c.count}>
              {c.name}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Piece">
        <div className="flex flex-wrap gap-2">
          {filters.types.map((t) => (
            <Chip key={t.value} active={state.type === t.value} onClick={() => toggle('type', t.value as ShopState['type'])} count={t.count}>
              {typeLabel[t.value] ?? t.value}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Fabric">
        <div className="flex flex-wrap gap-2">
          {filters.fabrics.map((f) => (
            <Chip key={f.value} active={state.fabric === f.value} onClick={() => toggle('fabric', f.value)} count={f.count}>
              {f.value}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Colour">
        <div className="grid grid-cols-6 gap-2.5">
          {filters.colors.map((c) => {
            const active = state.color === c.value;
            const hex = COLOR_HEX[c.value] ?? '#999';
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={active}
                aria-label={`${colorLabel(c.value)} (${c.count})`}
                title={`${colorLabel(c.value)} · ${c.count}`}
                onClick={() => toggle('color', c.value)}
                className={cn('relative grid aspect-square place-items-center rounded-full ring-offset-2 ring-offset-bg transition hover:scale-110', active ? 'ring-2 ring-maroon' : 'ring-1 ring-ink/10')}
                style={{ background: hex }}
              >
                {active && <Check className={cn('h-3.5 w-3.5', ['ivory', 'yellow', 'gold'].includes(c.value) ? 'text-ink' : 'text-white')} strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Price">
        <PriceRange
          min={lo}
          max={hi}
          value={[state.min ?? lo, state.max ?? hi]}
          onCommit={([a, b]) => onChange({ min: a > lo ? a : undefined, max: b < hi ? b : undefined })}
        />
      </Group>

      <Group title="Occasion">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-[15px]">
            Bridal only <span className="text-xs text-muted">({filters.bridal})</span>
          </span>
          <input type="checkbox" role="switch" checked={!!state.bridal} onChange={(e) => onChange({ bridal: e.target.checked || undefined })} className="peer sr-only" />
          <span className="relative h-7 w-12 rounded-full bg-ink/15 transition after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-maroon peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-crimson/25" />
        </label>
      </Group>
    </div>
  );
}
