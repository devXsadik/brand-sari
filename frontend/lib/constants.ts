import type { ProductQuery } from '@/types';

export const INTRO_KEY = 'resham:intro-seen';

// Shared by server prefetch (app/page.tsx) and client hooks (lib/queries.ts) so cache keys match.
export const PICK_A_SILK_QUERY = { type: 'SAREE', hasCutout: true, limit: 14 } satisfies ProductQuery;
export const WEAVE_QUERY = { type: 'SAREE', hasTexture: true, limit: 16 } satisfies ProductQuery;
export const BRIDAL_QUERY = { bridal: true, hasCutout: true, limit: 4 } satisfies ProductQuery;

/** Rack chip key ('all' | 'type:X' | 'tag:y') → products query. */
export function rackQuery(key: string): ProductQuery {
  const base: ProductQuery = { hasHanger: true, limit: 40 };
  const [kind, value] = key.split(':');
  if (kind === 'type') return { ...base, type: value as ProductQuery['type'] };
  if (kind === 'tag') return { ...base, tag: value };
  return base;
}

/** Neutral ivory silk shown on a weave ribbon whose slot is empty. */
export const EMPTY_SILK = '/media/texture?s=efe6d6&b=d9c7a3&pat=stripe';
