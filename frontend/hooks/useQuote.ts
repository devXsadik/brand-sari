'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { mutations } from '@/lib/api';
import type { CartLine } from '@/store/cart';
import { toLineInputs } from '@/store/cart';

/** Server-priced totals for the current bag (the only numbers checkout trusts). */
export function useQuote(lines: CartLine[], district?: string, enabled = true) {
  const items = toLineInputs(lines);
  return useQuery({
    queryKey: ['quote', items, district ?? null],
    queryFn: () => mutations.quote(items, district),
    enabled: enabled && items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}
