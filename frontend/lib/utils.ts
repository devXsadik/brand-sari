import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const bdt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
/** ৳63,810 — Bangladeshi grouping (lakh) via en-IN. */
export const formatBDT = (n: number) => `৳${bdt.format(Math.round(n))}`;

/** Generated SVG media (/media/...) is already vector — skip the image optimiser. */
export const isVectorMedia = (src: string) => src.startsWith('/media/') || src.endsWith('.svg');

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const typeLabel: Record<string, string> = {
  SAREE: 'Saree',
  LEHENGA: 'Lehenga',
  BLOUSE: 'Blouse',
  JEWELLERY: 'Jewellery',
  ACCESSORY: 'Accessory',
};

/** "Waist belt" style labels for look pieces, inferred from tags. */
export function pieceLabel(p: { type: string; tags: string[] }) {
  const t = p.tags;
  if (t.includes('necklace')) return 'Necklace';
  if (t.includes('earrings')) return 'Earrings';
  if (t.includes('bangles')) return 'Bangles';
  if (t.includes('belt')) return 'Waist belt';
  return typeLabel[p.type] ?? p.type;
}
