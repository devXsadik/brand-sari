import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import type { LineInput } from '../validators/order.validator';

const lineSelect = {
  id: true,
  quantity: true,
  bundleId: true,
  product: { select: { id: true, slug: true, name: true, price: true, images: true, cutoutImage: true, type: true, stock: true } },
} as const;

type Row = { id: string; quantity: number; bundleId: string; product: { id: string; slug: string; name: string; price: number; images: string[]; cutoutImage: string | null; type: string; stock: number } };

/** Shape the client's cart store uses. */
const toLine = (r: Row) => ({
  id: r.id,
  productId: r.product.id,
  slug: r.product.slug,
  name: r.product.name,
  price: r.product.price,
  image: r.product.images[0] ?? r.product.cutoutImage ?? '',
  type: r.product.type,
  stock: r.product.stock,
  qty: r.quantity,
  bundleId: r.bundleId || undefined,
});

export async function getCart(userId: string) {
  const rows = await prisma.cartItem.findMany({ where: { userId, product: { published: true } }, select: lineSelect, orderBy: { createdAt: 'asc' } });
  return rows.map(toLine);
}

async function publishedIds(ids: string[]) {
  const found = await prisma.product.findMany({ where: { id: { in: ids }, published: true }, select: { id: true } });
  return new Set(found.map((p) => p.id));
}

/** Replace the whole cart (the client store is authoritative while signed in). */
export async function replaceCart(userId: string, items: LineInput[]) {
  const ok = await publishedIds(items.map((i) => i.productId));
  const merged = new Map<string, LineInput>();
  items
    .filter((i) => ok.has(i.productId))
    .forEach((i) => {
      const k = `${i.productId}|${i.bundleId}`;
      const prev = merged.get(k);
      merged.set(k, { ...i, quantity: Math.min(10, (prev?.quantity ?? 0) + i.quantity) });
    });
  await prisma.$transaction([
    prisma.cartItem.deleteMany({ where: { userId } }),
    prisma.cartItem.createMany({
      data: [...merged.values()].map((i) => ({ userId, productId: i.productId, quantity: i.quantity, bundleId: i.bundleId })),
    }),
  ]);
  return getCart(userId);
}

/**
 * Merge a guest cart into the saved one at sign-in. Uses the larger quantity
 * rather than the sum, so merging the same bag twice changes nothing.
 */
export async function mergeCart(userId: string, items: LineInput[]) {
  const ok = await publishedIds(items.map((i) => i.productId));
  const saved = await prisma.cartItem.findMany({ where: { userId }, select: { productId: true, bundleId: true, quantity: true } });
  const savedQty = new Map(saved.map((s) => [`${s.productId}|${s.bundleId}`, s.quantity]));
  await prisma.$transaction(
    items
      .filter((i) => ok.has(i.productId))
      .map((i) => {
        const quantity = Math.min(10, Math.max(i.quantity, savedQty.get(`${i.productId}|${i.bundleId}`) ?? 0));
        return prisma.cartItem.upsert({
          where: { userId_productId_bundleId: { userId, productId: i.productId, bundleId: i.bundleId } },
          create: { userId, productId: i.productId, quantity, bundleId: i.bundleId },
          update: { quantity },
        });
      }),
  );
  return getCart(userId);
}

export async function addItem(userId: string, i: LineInput) {
  if (!(await publishedIds([i.productId])).has(i.productId)) throw ApiError.notFound('This piece is no longer available');
  const key = { userId_productId_bundleId: { userId, productId: i.productId, bundleId: i.bundleId } };
  const existing = await prisma.cartItem.findUnique({ where: key, select: { quantity: true } });
  await prisma.cartItem.upsert({
    where: key,
    create: { userId, productId: i.productId, quantity: i.quantity, bundleId: i.bundleId },
    update: { quantity: Math.min(10, (existing?.quantity ?? 0) + i.quantity) },
  });
  return getCart(userId);
}

export async function setQuantity(userId: string, id: string, quantity: number) {
  const { count } =
    quantity <= 0
      ? await prisma.cartItem.deleteMany({ where: { id, userId } })
      : await prisma.cartItem.updateMany({ where: { id, userId }, data: { quantity: Math.min(10, quantity) } });
  if (!count) throw ApiError.notFound('Item not in your bag');
  return getCart(userId);
}

export async function removeItem(userId: string, id: string) {
  await prisma.cartItem.deleteMany({ where: { id, userId } });
  return getCart(userId);
}

export async function clearCart(userId: string) {
  await prisma.cartItem.deleteMany({ where: { userId } });
}

/* ------------------------------------------------------------------ wishlist */

const wishSelect = {
  product: { select: { id: true, slug: true, name: true, price: true, images: true, cutoutImage: true } },
} as const;

export async function getWishlist(userId: string) {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId, product: { published: true } },
    select: wishSelect,
    orderBy: { createdAt: 'desc' },
  });
  return rows.map(({ product: p }) => ({ productId: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? p.cutoutImage ?? '' }));
}

export async function addWish(userId: string, productIds: string[]) {
  const ok = await publishedIds(productIds);
  await prisma.wishlistItem.createMany({
    data: productIds.filter((id) => ok.has(id)).map((productId) => ({ userId, productId })),
    skipDuplicates: true,
  });
  return getWishlist(userId);
}

export async function replaceWishlist(userId: string, productIds: string[]) {
  const ok = await publishedIds(productIds);
  await prisma.$transaction([
    prisma.wishlistItem.deleteMany({ where: { userId } }),
    prisma.wishlistItem.createMany({
      data: [...new Set(productIds)].filter((id) => ok.has(id)).map((productId) => ({ userId, productId })),
      skipDuplicates: true,
    }),
  ]);
  return getWishlist(userId);
}

export async function removeWish(userId: string, productId: string) {
  await prisma.wishlistItem.deleteMany({ where: { userId, productId } });
  return getWishlist(userId);
}
