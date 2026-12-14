import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import type { ProductQuery } from '../validators/product.validator';

export const productSelect = {
  id: true,
  name: true,
  slug: true,
  type: true,
  fabric: true,
  description: true,
  price: true,
  comparePrice: true,
  stock: true,
  colors: true,
  cardColor: true,
  images: true,
  cutoutImage: true,
  hangerImage: true,
  fabricTexture: true,
  tags: true,
  isBridal: true,
  sortOrder: true,
  category: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.ProductSelect;

const orderBy: Record<ProductQuery['sort'], Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  newest: [{ createdAt: 'desc' }],
  'price-asc': [{ price: 'asc' }],
  'price-desc': [{ price: 'desc' }],
};

export async function listProducts(q: ProductQuery) {
  const where: Prisma.ProductWhereInput = { published: true };
  if (q.category) where.category = { slug: q.category };
  if (q.type) where.type = q.type;
  if (q.fabric) where.fabric = { equals: q.fabric, mode: 'insensitive' };
  if (q.color) where.colors = { has: q.color };
  if (q.tag) where.tags = { has: q.tag };
  if (q.bridal !== undefined) where.isBridal = q.bridal;
  if (q.hasCutout) where.cutoutImage = { not: null };
  if (q.hasTexture) where.fabricTexture = { not: null };
  if (q.hasHanger) where.hangerImage = { not: null };
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = { gte: q.minPrice, lte: q.maxPrice };
  }
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: 'insensitive' } },
      { fabric: { contains: q.q, mode: 'insensitive' } },
      { tags: { has: q.q.toLowerCase() } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      select: productSelect,
      orderBy: orderBy[q.sort],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    meta: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) },
  };
}

export function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, published: true },
    select: {
      ...productSelect,
      lookItems: {
        select: {
          look: {
            select: {
              id: true,
              name: true,
              slug: true,
              items: {
                orderBy: { position: 'asc' },
                select: { position: true, product: { select: productSelect } },
              },
            },
          },
        },
        take: 1,
      },
    },
  });
}

/** Counts for The Rack filter chips. */
export async function getProductFacets() {
  const base: Prisma.ProductWhereInput = { published: true, hangerImage: { not: null } };
  const [all, sarees, lehengas, fullSleeve, halfSleeve, checked, zari] = await prisma.$transaction([
    prisma.product.count({ where: base }),
    prisma.product.count({ where: { ...base, type: 'SAREE' } }),
    prisma.product.count({ where: { ...base, type: 'LEHENGA' } }),
    prisma.product.count({ where: { ...base, tags: { has: 'full-sleeve' } } }),
    prisma.product.count({ where: { ...base, tags: { has: 'half-sleeve' } } }),
    prisma.product.count({ where: { ...base, tags: { has: 'checked' } } }),
    prisma.product.count({ where: { ...base, tags: { has: 'zari' } } }),
  ]);
  return [
    { key: 'all', label: 'All pieces', count: all },
    { key: 'type:SAREE', label: 'Sarees', count: sarees },
    { key: 'type:LEHENGA', label: 'Lehengas', count: lehengas },
    { key: 'tag:full-sleeve', label: 'Full-Sleeve Blouses', count: fullSleeve },
    { key: 'tag:half-sleeve', label: 'Half-Sleeve Blouses', count: halfSleeve },
    { key: 'tag:checked', label: 'Checked Sarees', count: checked },
    { key: 'tag:zari', label: 'Zari & Brocade', count: zari },
  ];
}

/** Up to 8 pieces that sit next to this one: same category first, then same type. */
export async function getRelatedProducts(slug: string) {
  const p = await prisma.product.findFirst({
    where: { slug, published: true },
    select: { id: true, type: true, categoryId: true },
  });
  if (!p) return null;
  const sameCategory = p.categoryId
    ? await prisma.product.findMany({
        where: { published: true, categoryId: p.categoryId, id: { not: p.id }, type: p.type },
        select: productSelect,
        orderBy: { sortOrder: 'asc' },
        take: 8,
      })
    : [];
  if (sameCategory.length >= 8) return sameCategory;
  const more = await prisma.product.findMany({
    where: { published: true, type: p.type, id: { notIn: [p.id, ...sameCategory.map((x) => x.id)] } },
    select: productSelect,
    orderBy: { sortOrder: 'asc' },
    take: 8 - sameCategory.length,
  });
  return [...sameCategory, ...more];
}

/** Options and counts for the /shop filter panel. */
export async function getShopFilters() {
  const products = await prisma.product.findMany({
    where: { published: true },
    select: { fabric: true, colors: true, price: true, type: true, isBridal: true, category: { select: { slug: true, name: true } } },
  });
  const tally = (keys: (string | null | undefined)[]) => {
    const m = new Map<string, number>();
    keys.forEach((k) => k && m.set(k, (m.get(k) ?? 0) + 1));
    return [...m.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  };
  const categories = new Map<string, { slug: string; name: string; count: number }>();
  products.forEach((p) => {
    if (!p.category) return;
    const c = categories.get(p.category.slug) ?? { ...p.category, count: 0 };
    c.count += 1;
    categories.set(p.category.slug, c);
  });
  const prices = products.map((p) => p.price);
  return {
    categories: [...categories.values()],
    types: tally(products.map((p) => p.type)),
    fabrics: tally(products.map((p) => p.fabric)),
    colors: tally(products.flatMap((p) => p.colors)),
    bridal: products.filter((p) => p.isBridal).length,
    price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
  };
}
