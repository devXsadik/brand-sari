import type { ProductQuery, ProductType } from '@/types';

/** Shop state lives in the URL so filters are shareable and survive back/forward. */
export interface ShopState {
  category?: string;
  type?: ProductType;
  fabric?: string;
  color?: string;
  bridal?: boolean;
  min?: number;
  max?: number;
  q?: string;
  sort: NonNullable<ProductQuery['sort']>;
}

export const SHOP_PAGE_SIZE = 12;
const SORTS = ['featured', 'newest', 'price-asc', 'price-desc'] as const;
const TYPES = ['SAREE', 'LEHENGA', 'BLOUSE', 'JEWELLERY', 'ACCESSORY'] as const;

export const SORT_LABELS: Record<ShopState['sort'], string> = {
  featured: 'Featured',
  newest: 'Newest',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
};

type Params = URLSearchParams | Record<string, string | string[] | undefined>;
const read = (p: Params, k: string) => {
  const v = p instanceof URLSearchParams ? p.get(k) : p[k];
  return (Array.isArray(v) ? v[0] : v) || undefined;
};
const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export function parseShopState(p: Params): ShopState {
  const sort = read(p, 'sort');
  const type = read(p, 'type');
  return {
    category: read(p, 'category'),
    type: TYPES.includes(type as ProductType) ? (type as ProductType) : undefined,
    fabric: read(p, 'fabric'),
    color: read(p, 'color'),
    bridal: read(p, 'bridal') === 'true' ? true : undefined,
    min: num(read(p, 'min')),
    max: num(read(p, 'max')),
    q: read(p, 'q')?.slice(0, 100),
    sort: SORTS.includes(sort as ShopState['sort']) ? (sort as ShopState['sort']) : 'featured',
  };
}

export function shopStateToSearch(s: ShopState) {
  const sp = new URLSearchParams();
  if (s.category) sp.set('category', s.category);
  if (s.type) sp.set('type', s.type);
  if (s.fabric) sp.set('fabric', s.fabric);
  if (s.color) sp.set('color', s.color);
  if (s.bridal) sp.set('bridal', 'true');
  if (s.min !== undefined) sp.set('min', String(s.min));
  if (s.max !== undefined) sp.set('max', String(s.max));
  if (s.q) sp.set('q', s.q);
  if (s.sort !== 'featured') sp.set('sort', s.sort);
  return sp.toString();
}

export function shopQuery(s: ShopState, page = 1): ProductQuery {
  return {
    category: s.category,
    type: s.type,
    fabric: s.fabric,
    color: s.color,
    bridal: s.bridal,
    minPrice: s.min,
    maxPrice: s.max,
    q: s.q,
    sort: s.sort,
    page,
    limit: SHOP_PAGE_SIZE,
  };
}

/** Query key shared by the server prefetch and the client infinite query. */
export const shopKey = (s: ShopState) => ['shop', shopStateToSearch(s)] as const;

/** Display colour for a colour name from the catalogue. */
export const COLOR_HEX: Record<string, string> = {
  black: '#1d1b22',
  blue: '#1f4fa8',
  crimson: '#c8102e',
  gold: '#d4a537',
  green: '#1f7a4a',
  indigo: '#2e2a7a',
  ivory: '#f4ecd8',
  jade: '#2f8f7a',
  lavender: '#a690d0',
  magenta: '#b0236b',
  maroon: '#6b0f1a',
  midnight: '#1a2244',
  mustard: '#d1a22b',
  orange: '#e0702a',
  pink: '#e58fae',
  plum: '#6e2a5a',
  ranipink: '#d6246e',
  red: '#c41e2a',
  saffron: '#f19a1a',
  teal: '#0b6e70',
  wine: '#5a1526',
  yellow: '#f2c53d',
};

export const colorLabel = (c: string) => (c === 'ranipink' ? 'Rani pink' : c.charAt(0).toUpperCase() + c.slice(1));
