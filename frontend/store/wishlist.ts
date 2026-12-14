'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Product } from '@/types';

export interface WishItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
}

interface WishlistState {
  items: WishItem[];
  toggle: (p: Product) => boolean; // returns true if now wished
  has: (id: string) => boolean;
  remove: (id: string) => void;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (p) => {
        const exists = get().items.some((i) => i.productId === p.id);
        set((s) => ({
          items: exists
            ? s.items.filter((i) => i.productId !== p.id)
            : [...s.items, { productId: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? '' }],
        }));
        return !exists;
      },
      has: (id) => get().items.some((i) => i.productId === id),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.productId !== id) })),
    }),
    { name: 'resham-wishlist', storage: createJSONStorage(() => localStorage) },
  ),
);
