'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Product } from '@/types';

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
  add: (p: Product, opts?: { qty?: number; bundleId?: string }) => void;
  addMany: (ps: Product[], bundleId?: string) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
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
    }),
    {
      name: 'resham-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty * l.price, 0);
