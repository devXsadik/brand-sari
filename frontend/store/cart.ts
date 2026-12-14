'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { LineInput, Product, ServerCartLine } from '@/types';

export interface CartLine {
  key: string; // productId[:bundleId]
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  type: Product['type'];
  qty: number;
  bundleId?: string; // look:<slug> | weave:<id>
}

interface CartState {
  lines: CartLine[];
  open: boolean;
  /** user id this bag belongs to; null = guest bag (merged into the account at sign-in) */
  ownerId: string | null;
  add: (p: Product, opts?: { qty?: number; bundleId?: string }) => void;
  addMany: (ps: Product[], bundleId?: string) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  /** replace with the server's copy (fresh prices and names) */
  hydrate: (lines: ServerCartLine[], ownerId: string | null) => void;
}

const toLine = (p: Product, qty: number, bundleId?: string): CartLine => ({
  key: bundleId ? `${p.id}:${bundleId}` : p.id,
  productId: p.id,
  slug: p.slug,
  name: p.name,
  price: p.price, // display only — the server recalculates every price at checkout
  image: p.images[0] ?? p.cutoutImage ?? '',
  type: p.type,
  qty,
  bundleId,
});

function merge(lines: CartLine[], line: CartLine) {
  const existing = lines.find((l) => l.key === line.key);
  if (!existing) return [...lines, line];
  return lines.map((l) => (l.key === line.key ? { ...l, qty: Math.min(10, l.qty + line.qty) } : l));
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      ownerId: null,
      add: (p, { qty = 1, bundleId } = {}) => set((s) => ({ lines: merge(s.lines, toLine(p, qty, bundleId)) })),
      addMany: (ps, bundleId) =>
        set((s) => ({ lines: ps.reduce((acc, p) => merge(acc, toLine(p, 1, bundleId)), s.lines) })),
      setQty: (key, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.key !== key) : s.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(10, qty) } : l)),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      hydrate: (server, ownerId) =>
        set({
          ownerId,
          lines: server.map((l) => ({
            key: l.bundleId ? `${l.productId}:${l.bundleId}` : l.productId,
            productId: l.productId,
            slug: l.slug,
            name: l.name,
            price: l.price,
            image: l.image,
            type: l.type,
            qty: l.qty,
            bundleId: l.bundleId,
          })),
        }),
    }),
    {
      name: 'resham-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines, ownerId: s.ownerId }),
    },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty * l.price, 0);

export const toLineInputs = (lines: CartLine[]): LineInput[] =>
  lines.map((l) => ({ productId: l.productId, quantity: l.qty, bundleId: l.bundleId }));

/** Lines grouped by bundle id ('' = single pieces, listed last). */
export function groupLines(lines: CartLine[]) {
  const groups = new Map<string, CartLine[]>();
  lines.forEach((l) => {
    const k = l.bundleId ?? '';
    groups.set(k, [...(groups.get(k) ?? []), l]);
  });
  return [...groups.entries()].sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : 0));
}
