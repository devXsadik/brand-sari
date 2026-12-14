import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type {
  Address,
  AddressInput,
  ApiResponse,
  BridalRequestInput,
  Category,
  CheckoutInput,
  Facet,
  LineInput,
  Look,
  MarqueeItem,
  MuseData,
  Order,
  Product,
  ProductDetail,
  ProductQuery,
  Quote,
  ServerCartLine,
  ShopFilters,
  Story,
  User,
  WeaveOffer,
  WishLine, Testimonial } from '@/types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15_000,
  // the API refuses cookie-authenticated writes without this header (CSRF guard)
  headers: { 'x-resham-client': 'web' },
});

/* ------------------------------------------------ silent refresh on 401 */

let refreshing: Promise<boolean> | null = null;
let onExpired: (() => void) | null = null;
/** SessionSync registers this so a dead session logs the shopper out locally. */
export const setSessionExpiredHandler = (fn: () => void) => (onExpired = fn);

export function refreshSession() {
  refreshing ??= api
    .post('/auth/refresh', undefined, { _skipRefresh: true } as object)
    .then(() => true)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean; _skipRefresh?: boolean };

api.interceptors.response.use(undefined, async (err: AxiosError) => {
  const cfg = err.config as RetryConfig | undefined;
  const url = cfg?.url ?? '';
  if (typeof window === 'undefined' || err.response?.status !== 401 || !cfg || cfg._retried || cfg._skipRefresh || url.startsWith('/auth/login') || url.startsWith('/auth/register') || url.startsWith('/auth/refresh')) {
    throw err;
  }
  cfg._retried = true;
  // guests have nothing to refresh (see SESSION_HINT in store/auth)
  let hint = false;
  try {
    hint = localStorage.getItem('resham:session') === '1';
  } catch {}
  if (!hint) throw err;
  if (await refreshSession()) return api.request(cfg);
  onExpired?.();
  throw err;
});

/* ------------------------------------------------ reads */

const get = async <T>(url: string, params?: object) => (await api.get<ApiResponse<T>>(url, { params })).data;
const data = async <T>(p: Promise<{ data: ApiResponse<T> }>) => (await p).data.data;

export const fetchers = {
  categories: async () => (await get<Category[]>('/categories')).data,
  products: (q: ProductQuery = {}) => get<Product[]>('/products', q),
  productList: async (q: ProductQuery = {}) => (await get<Product[]>('/products', q)).data,
  facets: async () => (await get<Facet[]>('/products/facets')).data,
  shopFilters: async () => (await get<ShopFilters>('/products/filters')).data,
  product: async (slug: string) => (await get<ProductDetail>(`/products/${slug}`)).data,
  related: async (slug: string) => (await get<Product[]>(`/products/${slug}/related`)).data,
  looks: async () => (await get<Look[]>('/looks')).data,
  look: async (slug: string) => (await get<Look>(`/looks/${slug}`)).data,
  stories: async () => (await get<Story[]>('/stories')).data,
  muse: async () => (await get<MuseData>('/muse')).data,
  marquee: async () => (await get<MarqueeItem[]>('/marquee')).data,
  testimonials: async () => (await get<Testimonial[]>('/testimonials')).data,
  weaveOffer: async () => (await get<WeaveOffer | null>('/weave-offer')).data,

  me: async () => (await get<User>('/auth/me')).data,
  addresses: async () => (await get<Address[]>('/account/addresses')).data,
  myOrders: async () => (await get<Order[]>('/orders/my')).data,
  order: async (id: string, key?: string) => (await get<Order>(`/orders/${id}`, key ? { key } : undefined)).data,
};

/* ------------------------------------------------ writes */

export const mutations = {
  bridalRequest: async (input: BridalRequestInput) =>
    (await api.post<ApiResponse<{ id: string }>>('/bridal-requests', input)).data,
  newsletter: async (email: string) => (await api.post<ApiResponse<null>>('/newsletter', { email })).data,

  register: (input: { name: string; email: string; password: string; phone?: string }) =>
    data<User>(api.post('/auth/register', input)),
  login: (input: { email: string; password: string }) => data<User>(api.post('/auth/login', input)),
  logout: () => api.post('/auth/logout'),
  updateProfile: (input: { name?: string; phone?: string | null }) => data<User>(api.patch('/auth/me', input)),

  addAddress: (input: AddressInput) => data<Address>(api.post('/account/addresses', input)),
  updateAddress: (id: string, input: Partial<AddressInput>) => data<Address>(api.patch(`/account/addresses/${id}`, input)),
  deleteAddress: (id: string) => api.delete(`/account/addresses/${id}`),

  getCart: () => data<ServerCartLine[]>(api.get('/cart')),
  mergeCart: (items: LineInput[]) => data<ServerCartLine[]>(api.post('/cart/merge', { items })),
  replaceCart: (items: LineInput[]) => data<ServerCartLine[]>(api.put('/cart', { items })),
  getWishlist: () => data<WishLine[]>(api.get('/wishlist')),
  addWishlist: (productIds: string[]) => data<WishLine[]>(api.post('/wishlist', { productIds })),
  replaceWishlist: (productIds: string[]) => data<WishLine[]>(api.put('/wishlist', { productIds })),

  quote: (items: LineInput[], district?: string) => data<Quote>(api.post('/orders/quote', { items, district })),
  placeOrder: (input: CheckoutInput) => data<Order>(api.post('/orders', input)),
  startPayment: (orderId: string, key?: string) =>
    data<{ url: string; tranId: string; mock: boolean }>(api.post('/payments/sslcommerz/init', { orderId, key })),
};

/* ------------------------------------------------ errors */

export interface ApiErrorBody {
  message?: string;
  details?: Record<string, string[]> | Record<string, unknown>;
}

export const apiErrorBody = (err: unknown): ApiErrorBody | undefined =>
  axios.isAxiosError(err) ? (err.response?.data as ApiErrorBody | undefined) : undefined;

export const apiStatus = (err: unknown) => (axios.isAxiosError(err) ? err.response?.status : undefined);

/** Human message from an axios error with our { message, details } envelope. */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as ApiErrorBody | undefined;
    const details = body?.details as Record<string, unknown> | undefined;
    const firstField = details && Object.values(details).find((v) => Array.isArray(v) && typeof v[0] === 'string');
    const first = Array.isArray(firstField) ? (firstField[0] as string) : undefined;
    // validation errors carry a useful field message; other errors carry a useful message
    return (body?.message === 'Validation failed' ? first : undefined) ?? body?.message ?? first ?? (err.code === 'ERR_NETWORK' ? 'Cannot reach the server.' : fallback);
  }
  return fallback;
}

/** Field errors keyed by dotted path ('customer.phone'). */
export function apiFieldErrors(err: unknown): Record<string, string> {
  const details = apiErrorBody(err)?.details as Record<string, unknown> | undefined;
  const out: Record<string, string> = {};
  if (!details) return out;
  for (const [k, v] of Object.entries(details)) if (Array.isArray(v) && typeof v[0] === 'string') out[k] = v[0];
  return out;
}
