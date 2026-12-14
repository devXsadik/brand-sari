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
