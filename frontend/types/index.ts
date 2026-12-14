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
