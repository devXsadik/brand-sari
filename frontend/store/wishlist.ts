'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Product, WishLine } from '@/types';

export type WishItem = WishLine;

interface WishlistState {
  items: WishItem[];
  open: boolean;
  /** user id these items belong to; null = guest list (merged at sign-in) */
  ownerId: string | null;
  toggle: (p: Pick<Product, 'id' | 'slug' | 'name' | 'price' | 'images'> & { cutoutImage?: string | null }) => boolean; // true if now wished
  has: (id: string) => boolean;
  remove: (id: string) => void;
  setOpen: (open: boolean) => void;
  hydrate: (items: WishItem[], ownerId: string | null) => void;
  clear: () => void;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      open: false,
      ownerId: null,
      toggle: (p) => {
        const exists = get().items.some((i) => i.productId === p.id);
        set((s) => ({
          items: exists
            ? s.items.filter((i) => i.productId !== p.id)
            : [{ productId: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? p.cutoutImage ?? '' }, ...s.items],
        }));
        return !exists;
      },
      has: (id) => get().items.some((i) => i.productId === id),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.productId !== id) })),
      setOpen: (open) => set({ open }),
      hydrate: (items, ownerId) => set({ items, ownerId }),
      clear: () => set({ items: [], ownerId: null }),
    }),
    {
      name: 'resham-wishlist',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items, ownerId: s.ownerId }),
    },
  ),
);
