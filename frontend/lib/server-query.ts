import { QueryClient } from '@tanstack/react-query';

/** Fresh QueryClient per request for server-side prefetch + dehydrate. */
export const makeServerQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 0 } } });
