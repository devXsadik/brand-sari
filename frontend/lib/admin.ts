'use client';

import { api } from './api';
import type { OrderStatus, PaymentMethod, PaymentStatus, PricedLine, ProductType } from '@/types';

/* ------------------------------------------------------------------ types */

export interface AdminCategory { id: string; name: string; slug: string; sortOrder: number; _count?: { products: number } }

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  fabric: string | null;
  description: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  colors: string[];
  cardColor: string | null;
  images: string[];
  cutoutImage: string | null;
  hangerImage: string | null;
  fabricTexture: string | null;
  tags: string[];
  isBridal: boolean;
  published: boolean;
  sortOrder: number;
  updatedAt: string;
}
export type ProductInput = Omit<AdminProduct, 'id' | 'category' | 'updatedAt'>;

export interface AdminLook {
  id: string;
  name: string;
  slug: string;
  modelImage: string;
  description: string | null;
  sortOrder: number;
  items: { position: number; product: { id: string; name: string; slug: string; type: ProductType; price: number; images: string[]; stock: number } }[];
}
export interface LookInput { name: string; slug: string; modelImage: string; description: string | null; sortOrder: number; productIds: string[] }

export interface AdminOrderRow {
  id: string;
  orderNo: string;
  customerName: string;
  phone: string;
  district: string;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
  pieces: number;
}
export interface AdminOrder extends Omit<AdminOrderRow, 'pieces'> {
  email: string | null;
  address: string;
  area: string | null;
  items: PricedLine[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  tranId: string | null;
  valId: string | null;
  paidAt: string | null;
  notes: string | null;
  stockDeducted: boolean;
  updatedAt: string;
  user: { id: string; name: string; email: string } | null;
}
export interface Paged<T> { rows: T[]; meta: { page: number; limit: number; total: number; pages: number } }

export interface Stats {
  revenue: number;
  orders: number;
  ordersToday: number;
  revenueToday: number;
  pending: number;
  unpaidOnline: number;
  products: number;
  customers: number;
  bridalOpen: number;
  lowStock: { id: string; name: string; slug: string; stock: number; images: string[]; published: boolean }[];
  daily: { date: string; total: number }[];
  topProducts: { productId: string; name: string; slug: string; image: string; quantity: number; revenue: number }[];
}

export interface Customer { id: string; name: string; email: string; phone: string | null; createdAt: string; orders: number; spent: number }
export interface BridalRequest { id: string; name: string; phone: string; weddingDate: string | null; budget: string | null; message: string | null; handled: boolean; createdAt: string }
export interface WeaveOffer { id: string; requiredCount: number; discountPercent: number; active: boolean }
export interface Uploaded { url: string; type: 'IMAGE' | 'VIDEO'; storage: 'cloudinary' | 'local' }

/** generic rows for the simple content screens */
export type Row = Record<string, unknown> & { id: string };
export type SimpleResource = 'categories' | 'stories' | 'muse' | 'marquee' | 'testimonials';

/* -------------------------------------------------------------------- api */

const d = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const adminApi = {
  stats: () => d<Stats>(api.get('/admin/stats')),

  orders: (params: Record<string, string | number | undefined>) =>
    api.get('/admin/orders', { params }).then((r) => ({ rows: r.data.data as AdminOrderRow[], meta: r.data.meta }) as Paged<AdminOrderRow>),
  order: (id: string) => d<AdminOrder>(api.get(`/admin/orders/${id}`)),
  setStatus: (id: string, status: OrderStatus, notify: boolean) => d<AdminOrder>(api.patch(`/admin/orders/${id}/status`, { status, notify })),

  customers: (q?: string) => d<Customer[]>(api.get('/admin/customers', { params: { q: q || undefined } })),

  products: (q?: string) => d<AdminProduct[]>(api.get('/admin/products', { params: { q: q || undefined } })),
  product: (id: string) => d<AdminProduct>(api.get(`/admin/products/${id}`)),
  saveProduct: (body: ProductInput, id?: string) => d<AdminProduct>(id ? api.put(`/admin/products/${id}`, body) : api.post('/admin/products', body)),
  deleteProduct: (id: string) => api.delete(`/admin/products/${id}`),

  looks: () => d<AdminLook[]>(api.get('/admin/looks')),
  look: (id: string) => d<AdminLook>(api.get(`/admin/looks/${id}`)),
  saveLook: (body: LookInput, id?: string) => d<AdminLook>(id ? api.put(`/admin/looks/${id}`, body) : api.post('/admin/looks', body)),
  deleteLook: (id: string) => api.delete(`/admin/looks/${id}`),

  list: (r: SimpleResource) => d<Row[]>(api.get(`/admin/${r}`)),
  save: (r: SimpleResource, body: Record<string, unknown>, id?: string) => d<Row>(id ? api.put(`/admin/${r}/${id}`, body) : api.post(`/admin/${r}`, body)),
  remove: (r: SimpleResource, id: string) => api.delete(`/admin/${r}/${id}`),

  weave: () => d<WeaveOffer>(api.get('/admin/weave-offer')),
  saveWeave: (body: Omit<WeaveOffer, 'id'>) => d<WeaveOffer>(api.put('/admin/weave-offer', body)),

  bridal: () => d<BridalRequest[]>(api.get('/admin/bridal-requests')),
  setBridal: (id: string, handled: boolean) => d<BridalRequest>(api.patch(`/admin/bridal-requests/${id}`, { handled })),
  subscribers: () => d<{ id: string; email: string; createdAt: string }[]>(api.get('/admin/subscribers')),

  upload: (file: File, onProgress?: (pct: number) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    return d<Uploaded>(
      api.post('/admin/upload', fd, {
        timeout: 5 * 60_000,
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
      }),
    );
  },
};

export const STATUS_FLOW: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
export const dateTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });
export const dateOnly = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' });
