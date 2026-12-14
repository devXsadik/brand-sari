import type { OrderStatus, Prisma } from '@prisma/client';
import type { z } from 'zod';
import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { deductStock } from './order.service';
import { sendStatusUpdate } from './mail.service';
import type { PricedLine } from './pricing.service';
import type {
  categorySchema,
  lookSchema,
  marqueeSchema,
  museSchema,
  orderListQuery,
  productSchema,
  storySchema,
  testimonialSchema,
  weaveOfferSchema,
} from '../validators/admin.validator';

/* ------------------------------------------------------------------ helpers */

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000; // Bangladesh has no DST

/** Midnight in Dhaka, `daysAgo` days back, as a UTC Date. */
function dhakaMidnight(daysAgo = 0) {
  const local = new Date(Date.now() + DHAKA_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysAgo) - DHAKA_OFFSET_MS);
}
const dhakaDay = (d: Date) => new Date(d.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'item';

/** A slug that is free in `table`, ignoring the row being edited. */
async function freeSlug(table: 'product' | 'category' | 'look', base: string, exceptId?: string) {
  const root = slugify(base);
  for (let i = 0; i < 50; i++) {
    const candidate = i ? `${root}-${i + 1}` : root;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hit = await (prisma[table] as any).findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!hit || hit.id === exceptId) return candidate;
  }
  throw ApiError.badRequest('Could not find a free slug', { slug: ['Choose a slug'] });
}

/** An explicit slug must be free; a missing one is derived from the name. */
async function resolveSlug(table: 'product' | 'category' | 'look', given: string | undefined, name: string, exceptId?: string) {
  if (!given) return freeSlug(table, name, exceptId);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hit = await (prisma[table] as any).findUnique({ where: { slug: given }, select: { id: true } });
  if (hit && hit.id !== exceptId) throw new ApiError(409, 'That slug is already used', { slug: ['Already used by another item'] });
  return given;
}

const linesOf = (items: Prisma.JsonValue) => (Array.isArray(items) ? (items as unknown as PricedLine[]) : []);

/* -------------------------------------------------------------------- stats */

export async function getStats() {
  const today = dhakaMidnight(0);
  const since14 = dhakaMidnight(13);
  const since90 = dhakaMidnight(89);
  const live = { status: { not: 'CANCELLED' as OrderStatus } };

  const [revenue, ordersToday, revenueToday, pending, unpaidOnline, lowStock, recent, products, customers, bridalOpen] = await Promise.all([
    prisma.order.aggregate({ where: live, _sum: { total: true }, _count: true }),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.order.aggregate({ where: { ...live, createdAt: { gte: today } }, _sum: { total: true } }),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.order.count({ where: { paymentMethod: 'SSLCOMMERZ', paymentStatus: { not: 'PAID' }, status: { not: 'CANCELLED' } } }),
    prisma.product.findMany({
      where: { stock: { lte: 3 } },
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
      take: 8,
      select: { id: true, name: true, slug: true, stock: true, images: true, published: true },
    }),
    prisma.order.findMany({ where: { ...live, createdAt: { gte: since90 } }, select: { items: true, total: true, createdAt: true } }),
    prisma.product.count(),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.bridalRequest.count({ where: { handled: false } }),
  ]);

  // revenue per Dhaka day for the last 14 days
  const days = new Map<string, number>();
  for (let i = 13; i >= 0; i--) days.set(dhakaDay(dhakaMidnight(i)), 0);
  // top products by revenue over 90 days
  const top = new Map<string, { productId: string; name: string; slug: string; image: string; quantity: number; revenue: number }>();
  for (const o of recent) {
    if (o.createdAt >= since14) {
      const k = dhakaDay(o.createdAt);
      if (days.has(k)) days.set(k, days.get(k)! + o.total);
    }
    for (const l of linesOf(o.items)) {
      const t = top.get(l.productId) ?? { productId: l.productId, name: l.name, slug: l.slug, image: l.image, quantity: 0, revenue: 0 };
      t.quantity += l.quantity;
      t.revenue += l.lineTotal;
      top.set(l.productId, t);
    }
  }

  return {
    revenue: revenue._sum.total ?? 0,
    orders: revenue._count,
    ordersToday,
    revenueToday: revenueToday._sum.total ?? 0,
    pending,
    unpaidOnline,
    products,
    customers,
    bridalOpen,
    lowStock,
    daily: [...days].map(([date, total]) => ({ date, total })),
    topProducts: [...top.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6),
  };
}

/* ------------------------------------------------------------------- orders */

export async function listOrders(q: z.infer<typeof orderListQuery>) {
  const where: Prisma.OrderWhereInput = {
    ...(q.status && { status: q.status }),
    ...(q.payment && { paymentStatus: q.payment }),
    ...(q.method && { paymentMethod: q.method }),
    ...(q.q && {
      OR: [
        { orderNo: { contains: q.q, mode: 'insensitive' } },
        { customerName: { contains: q.q, mode: 'insensitive' } },
        { phone: { contains: q.q } },
        { email: { contains: q.q, mode: 'insensitive' } },
      ],
    }),
  };
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: {
        id: true,
        orderNo: true,
        customerName: true,
        phone: true,
        district: true,
        total: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        createdAt: true,
        items: true,
      },
    }),
    prisma.order.count({ where }),
  ]);
  return {
    rows: rows.map(({ items, ...o }) => ({ ...o, pieces: linesOf(items).reduce((n, l) => n + l.quantity, 0) })),
    meta: { page: q.page, limit: q.limit, total, pages: Math.max(1, Math.ceil(total / q.limit)) },
  };
}

export async function getOrder(id: string) {
  const o = await prisma.order.findUnique({ where: { id }, include: { user: { select: { id: true, name: true, email: true } } } });
  if (!o) throw ApiError.notFound('Order not found');
  return o;
}

/**
 * Move an order between statuses, keeping stock honest:
 * cancelling returns stock that was taken; re-activating (or confirming an unpaid online order by hand) takes it.
 */
export async function setOrderStatus(id: string, status: OrderStatus, notify: boolean) {
  const { order, changed } = await prisma.$transaction(
    async (tx) => {
      const o = await tx.order.findUnique({ where: { id } });
      if (!o) throw ApiError.notFound('Order not found');
      if (o.status === status) return { order: o, changed: false };

      const lines = linesOf(o.items);
      const data: Prisma.OrderUpdateInput = { status };

      if (status === 'CANCELLED' && o.stockDeducted) {
        for (const l of lines) await tx.product.update({ where: { id: l.productId }, data: { stock: { increment: l.quantity } } }).catch(() => null);
        data.stockDeducted = false;
      }
      if (status !== 'CANCELLED' && status !== 'PENDING' && !o.stockDeducted) {
        const short = await deductStock(tx, lines);
        if (short.length) throw new ApiError(409, `Not enough stock for ${short.join(', ')}`);
        data.stockDeducted = true;
      }
      if (status === 'DELIVERED' && o.paymentMethod === 'COD' && o.paymentStatus !== 'PAID') {
        data.paymentStatus = 'PAID';
        data.paidAt = new Date();
      }
      return { order: await tx.order.update({ where: { id }, data }), changed: true };
    },
    { isolationLevel: 'Serializable' },
  );
  if (changed && notify) void sendStatusUpdate(order);
  return order;
}

/* ---------------------------------------------------------------- customers */

export async function listCustomers(q?: string) {
  const users = await prisma.user.findMany({
    where: {
      role: 'CUSTOMER',
      ...(q && { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] }),
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } } },
  });
  const spend = await prisma.order.groupBy({
    by: ['userId'],
    where: { userId: { in: users.map((u) => u.id) }, status: { not: 'CANCELLED' } },
    _sum: { total: true },
  });
  const byUser = new Map(spend.map((s) => [s.userId, s._sum.total ?? 0]));
  return users.map(({ _count, ...u }) => ({ ...u, orders: _count.orders, spent: byUser.get(u.id) ?? 0 }));
}

/* ----------------------------------------------------------------- products */

export const listProducts = (q?: string) =>
  prisma.product.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { slug: { contains: q } }, { fabric: { contains: q, mode: 'insensitive' } }] } : undefined,
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    include: { category: { select: { id: true, name: true } } },
  });

export async function getProduct(id: string) {
  const p = await prisma.product.findUnique({ where: { id }, include: { category: { select: { id: true, name: true } } } });
  if (!p) throw ApiError.notFound('Product not found');
  return p;
}

type ProductInput = z.infer<typeof productSchema>;
export async function saveProduct(input: ProductInput, id?: string) {
  const { slug, categoryId, ...rest } = input;
  const data = { ...rest, slug: await resolveSlug('product', slug, rest.name, id), category: categoryId ? { connect: { id: categoryId } } : { disconnect: true } };
  if (id) return prisma.product.update({ where: { id }, data });
  const { category, ...create } = data;
  return prisma.product.create({ data: { ...create, ...(categoryId && { category }) } });
}

export const deleteProduct = (id: string) => prisma.product.delete({ where: { id } });

/* -------------------------------------------------------------------- looks */

const lookInclude = {
  items: {
    orderBy: { position: 'asc' },
    include: { product: { select: { id: true, name: true, slug: true, type: true, price: true, images: true, stock: true } } },
  },
} satisfies Prisma.LookInclude;

export const listLooks = () => prisma.look.findMany({ orderBy: { sortOrder: 'asc' }, include: lookInclude });

export async function getLook(id: string) {
  const l = await prisma.look.findUnique({ where: { id }, include: lookInclude });
  if (!l) throw ApiError.notFound('Look not found');
  return l;
}

export async function saveLook(input: z.infer<typeof lookSchema>, id?: string) {
  const { productIds, slug, ...rest } = input;
  const unique = [...new Set(productIds)];
  const found = await prisma.product.count({ where: { id: { in: unique } } });
  if (found !== unique.length) throw ApiError.badRequest('A piece in this look no longer exists', { productIds: ['Remove missing pieces'] });
  const finalSlug = await resolveSlug('look', slug, rest.name, id);

  return prisma.$transaction(async (tx) => {
    const look = id
      ? await tx.look.update({ where: { id }, data: { ...rest, slug: finalSlug } })
      : await tx.look.create({ data: { ...rest, slug: finalSlug } });
    await tx.lookItem.deleteMany({ where: { lookId: look.id } });
    if (unique.length) await tx.lookItem.createMany({ data: unique.map((productId, position) => ({ lookId: look.id, productId, position })) });
    return tx.look.findUniqueOrThrow({ where: { id: look.id }, include: lookInclude });
  });
}

export const deleteLook = (id: string) => prisma.look.delete({ where: { id } });

/* ------------------------------------------- simple content (generic CRUD) */

type Simple = {
  categories: z.infer<typeof categorySchema>;
  stories: z.infer<typeof storySchema>;
  muse: z.infer<typeof museSchema>;
  marquee: z.infer<typeof marqueeSchema>;
  testimonials: z.infer<typeof testimonialSchema>;
};
export type SimpleResource = keyof Simple;

const ORDER = { sortOrder: 'asc' } as const;

export const simple = {
  categories: {
    list: () => prisma.category.findMany({ orderBy: ORDER, include: { _count: { select: { products: true } } } }),
    create: async (d: Simple['categories']) => prisma.category.create({ data: { ...d, slug: await resolveSlug('category', d.slug, d.name) } }),
    update: async (id: string, d: Simple['categories']) =>
      prisma.category.update({ where: { id }, data: { ...d, slug: await resolveSlug('category', d.slug, d.name, id) } }),
    remove: (id: string) => prisma.category.delete({ where: { id } }),
  },
  stories: {
    list: () => prisma.story.findMany({ orderBy: ORDER, include: { product: { select: { id: true, name: true } } } }),
    create: (d: Simple['stories']) => prisma.story.create({ data: d }),
    update: (id: string, d: Simple['stories']) => prisma.story.update({ where: { id }, data: d }),
    remove: (id: string) => prisma.story.delete({ where: { id } }),
  },
  muse: {
    list: () => prisma.museMedia.findMany({ orderBy: [{ column: 'asc' }, ORDER] }),
    create: (d: Simple['muse']) => prisma.museMedia.create({ data: d }),
    update: (id: string, d: Simple['muse']) => prisma.museMedia.update({ where: { id }, data: d }),
    remove: (id: string) => prisma.museMedia.delete({ where: { id } }),
  },
  marquee: {
    list: () => prisma.marqueeItem.findMany({ orderBy: ORDER }),
    create: (d: Simple['marquee']) => prisma.marqueeItem.create({ data: d }),
    update: (id: string, d: Simple['marquee']) => prisma.marqueeItem.update({ where: { id }, data: d }),
    remove: (id: string) => prisma.marqueeItem.delete({ where: { id } }),
  },
  testimonials: {
    list: () => prisma.testimonial.findMany({ orderBy: [ORDER, { createdAt: 'desc' }] }),
    create: (d: Simple['testimonials']) => prisma.testimonial.create({ data: d }),
    update: (id: string, d: Simple['testimonials']) => prisma.testimonial.update({ where: { id }, data: d }),
    remove: (id: string) => prisma.testimonial.delete({ where: { id } }),
  },
};

/* -------------------------------------------------------------- weave offer */

export async function getWeaveOffer() {
  return (await prisma.weaveOffer.findFirst()) ?? prisma.weaveOffer.create({ data: {} });
}
export async function saveWeaveOffer(d: z.infer<typeof weaveOfferSchema>) {
  const current = await getWeaveOffer();
  return prisma.weaveOffer.update({ where: { id: current.id }, data: d });
}

/* ------------------------------------------------------------------- leads */

export const listBridal = () => prisma.bridalRequest.findMany({ orderBy: [{ handled: 'asc' }, { createdAt: 'desc' }], take: 300 });
export const setBridalHandled = (id: string, handled: boolean) => prisma.bridalRequest.update({ where: { id }, data: { handled } });
export const listSubscribers = () => prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' }, take: 1000 });
