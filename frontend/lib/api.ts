import axios from 'axios';
import type {
  ApiResponse,
  BridalRequestInput,
  Category,
  Facet,
  Look,
  MarqueeItem,
  MuseData,
  Product,
  ProductQuery,
  Story,
  WeaveOffer,
} from '@/types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 10_000,
});

const get = async <T>(url: string, params?: object) => (await api.get<ApiResponse<T>>(url, { params })).data;

export const fetchers = {
  categories: async () => (await get<Category[]>('/categories')).data,
  products: (q: ProductQuery = {}) => get<Product[]>('/products', q),
  productList: async (q: ProductQuery = {}) => (await get<Product[]>('/products', q)).data,
  facets: async () => (await get<Facet[]>('/products/facets')).data,
  product: async (slug: string) => (await get<Product>(`/products/${slug}`)).data,
  looks: async () => (await get<Look[]>('/looks')).data,
  look: async (slug: string) => (await get<Look>(`/looks/${slug}`)).data,
  stories: async () => (await get<Story[]>('/stories')).data,
  muse: async () => (await get<MuseData>('/muse')).data,
  marquee: async () => (await get<MarqueeItem[]>('/marquee')).data,
  weaveOffer: async () => (await get<WeaveOffer | null>('/weave-offer')).data,
};

export const mutations = {
  bridalRequest: async (input: BridalRequestInput) =>
    (await api.post<ApiResponse<{ id: string }>>('/bridal-requests', input)).data,
  newsletter: async (email: string) => (await api.post<ApiResponse<null>>('/newsletter', { email })).data,
};

/** Human message from an axios error with our { message, details } envelope. */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; details?: Record<string, string[]> } | undefined;
    const first = data?.details && Object.values(data.details)[0]?.[0];
    return first ?? data?.message ?? (err.code === 'ERR_NETWORK' ? 'Cannot reach the server.' : fallback);
  }
  return fallback;
}
