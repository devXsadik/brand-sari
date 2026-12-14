export type ProductType = 'SAREE' | 'LEHENGA' | 'BLOUSE' | 'JEWELLERY' | 'ACCESSORY';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  meta?: { page: number; limit: number; total: number; pages: number };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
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
  sortOrder: number;
  category: Pick<Category, 'id' | 'name' | 'slug'> | null;
}

export interface LookItem {
  position: number;
  product: Product;
}

export interface Look {
  id: string;
  name: string;
  slug: string;
  modelImage: string;
  description: string | null;
  sortOrder: number;
  items: LookItem[];
  total: number;
}

export interface Story {
  id: string;
  title: string;
  subtitle: string | null;
  fabricLabel: string | null;
  description: string | null;
  mediaUrl: string;
  mediaType: 'IMAGE' | 'VIDEO';
  posterUrl: string | null;
  product: Product | null;
  sortOrder: number;
}

export interface MuseMedia {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  url: string;
  posterUrl: string | null;
  alt: string | null;
  column: number;
}

export interface MarqueeItem {
  id: string;
  label: string;
  text: string;
}

export interface WeaveOffer {
  id: string;
  requiredCount: number;
  discountPercent: number;
  active: boolean;
}

export interface ProductQuery {
  fabric?: string;
  color?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  category?: string;
  type?: ProductType;
  tag?: string;
  bridal?: boolean;
  hasCutout?: boolean;
  hasTexture?: boolean;
  hasHanger?: boolean;
  sort?: 'featured' | 'newest' | 'price-asc' | 'price-desc';
  page?: number;
  limit?: number;
}

export interface Facet {
  key: string; // 'all' | 'type:SAREE' | 'tag:checked'
  label: string;
  count: number;
}

export interface MuseData {
  film: MuseMedia | null;
  left: MuseMedia[];
  right: MuseMedia[];
}

export type BridalBudget = 'UNDER_50K' | '50K_1L' | '1L_2L' | 'ABOVE_2L';

export interface BridalRequestInput {
  name: string;
  phone: string;
  weddingDate?: string;
  budget?: BridalBudget;
  message?: string;
}

/* ------------------------------------------------------------------ phase 3 */

export interface ProductDetail extends Product {
  lookItems: { look: { id: string; name: string; slug: string; items: LookItem[] } }[];
}

export interface FilterOption {
  value: string;
  count: number;
}

export interface ShopFilters {
  categories: { slug: string; name: string; count: number }[];
  types: FilterOption[];
  fabrics: FilterOption[];
  colors: FilterOption[];
  bridal: number;
  price: { min: number; max: number };
}

export type Role = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string | null;
  name: string;
  phone: string;
  line1: string;
  area: string | null;
  district: string;
  isDefault: boolean;
}

export type AddressInput = Omit<Address, 'id' | 'label' | 'area' | 'isDefault'> & { label?: string; area?: string; isDefault?: boolean };

export interface LineInput {
  productId: string;
  quantity: number;
  bundleId?: string;
}

export interface PricedLine {
  productId: string;
  slug: string;
  name: string;
  image: string;
  type: ProductType;
  fabric: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  bundleId: string;
}

export interface Quote {
  lines: PricedLine[];
  subtotal: number;
  discount: number;
  deliveryFee: number | null;
  total: number;
  bundles: { bundleId: string; kind: 'weave' | 'look'; valid: boolean; discount: number; note?: string }[];
  unavailable: string[];
  stockIssues: { productId: string; name: string; requested: number; available: number }[];
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'SSLCOMMERZ' | 'COD';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface Order {
  id: string;
  orderNo: string;
  accessKey?: string;
  customerName: string;
  phone: string;
  email: string | null;
  address: string;
  area: string | null;
  district: string;
  items: PricedLine[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutInput {
  customer: { name: string; phone: string; email?: string; address: string; area?: string; district: string; notes?: string };
  items: LineInput[];
  paymentMethod: PaymentMethod;
  expectedTotal?: number;
}

/** Cart line as the server returns it. */
export interface ServerCartLine {
  id: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  type: ProductType;
  stock: number;
  qty: number;
  bundleId?: string;
}

export interface WishLine {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  detail: string | null;
}
