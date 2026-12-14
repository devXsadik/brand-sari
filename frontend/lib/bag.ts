'use client';

import type { Product } from '@/types';
import { useCart } from '@/store/cart';
import { toast } from '@/store/toast';
import { flyToBag } from './fly-to-bag';
import { formatBDT } from './utils';

/** Add to bag with the fly-to-bag arc and a toast. Returns false when sold out. */
export function addToBag(p: Product, qty = 1, from?: Element | null, bundleId?: string) {
  if (p.stock <= 0) {
    toast({ title: 'Sold out', body: `${p.name} is waiting on the loom. Save it to your wishlist.` });
    return false;
  }
  useCart.getState().add(p, { qty: Math.min(qty, p.stock), bundleId });
  flyToBag(from ?? null, p.images[0] ?? p.cutoutImage ?? '');
  toast({ title: 'Added to your bag', body: `${p.name}${qty > 1 ? ` × ${qty}` : ''} · ${formatBDT(p.price * qty)}`, image: p.images[0] });
  return true;
}
