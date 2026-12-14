import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import type { AuthUser } from '../middlewares/auth';
import type { CreateOrderInput } from '../validators/order.validator';
import { priceLines, type PricedLine } from './pricing.service';
import { clearCart } from './cart.service';
import { sendOrderConfirmation } from './mail.service';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O/1/I
export const randomCode = (len: number) =>
  Array.from(crypto.randomBytes(len), (b) => ALPHABET[b % ALPHABET.length]).join('');

/** Fields a customer may see (no valId, no internal notes). */
export const orderPublicSelect = {
  id: true,
  orderNo: true,
  customerName: true,
  phone: true,
  email: true,
  address: true,
  area: true,
  district: true,
  items: true,
  subtotal: true,
  discount: true,
  deliveryFee: true,
  total: true,
  paymentMethod: true,
  paymentStatus: true,
  status: true,
  paidAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.OrderSelect;

/** Decrease stock only where enough remains. Returns the names that ran short. */
export async function deductStock(tx: Prisma.TransactionClient, lines: Pick<PricedLine, 'productId' | 'name' | 'quantity'>[]) {
  const perProduct = new Map<string, { name: string; qty: number }>();
  lines.forEach((l) => {
    const p = perProduct.get(l.productId) ?? { name: l.name, qty: 0 };
    p.qty += l.quantity;
    perProduct.set(l.productId, p);
  });
  const short: string[] = [];
  for (const [id, { name, qty }] of perProduct) {
    const { count } = await tx.product.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
    if (!count) short.push(name);
  }
  return short;
}

export async function createOrder(input: CreateOrderInput, user?: AuthUser) {
  const { customer, items, paymentMethod, expectedTotal } = input;

  const order = await prisma.$transaction(
    async (tx) => {
      const quote = await priceLines(items, customer.district, tx);

      if (quote.unavailable.length) {
        throw new ApiError(409, 'Some pieces in your bag are no longer available', { unavailable: quote.unavailable });
      }
      if (quote.stockIssues.length) {
        const first = quote.stockIssues[0];
        throw new ApiError(
          409,
          first.available
            ? `Only ${first.available} of ${first.name} left — please lower the quantity`
            : `${first.name} has just sold out`,
          { stock: quote.stockIssues },
        );
      }
      if (expectedTotal !== undefined && expectedTotal !== quote.total) {
        throw new ApiError(409, 'Prices changed since you opened checkout. Please review your total.', { total: quote.total });
      }

      // COD ships from stock right away; online orders deduct when the payment is validated
      let stockDeducted = false;
      if (paymentMethod === 'COD') {
        const short = await deductStock(tx, quote.lines);
        if (short.length) throw new ApiError(409, `${short[0]} has just sold out`); // rolls the transaction back
        stockDeducted = true;
      }

      const data = {
        userId: user?.id,
        customerName: customer.name,
        phone: customer.phone,
        email: customer.email ?? null,
        address: customer.address,
        area: customer.area,
        district: customer.district,
        notes: customer.notes,
        items: quote.lines as unknown as Prisma.InputJsonValue,
        subtotal: quote.subtotal,
        discount: quote.discount,
        deliveryFee: quote.deliveryFee ?? 0,
        total: quote.total,
        paymentMethod,
        stockDeducted,
      };

      for (let attempt = 0; ; attempt++) {
        try {
          return await tx.order.create({
            data: { ...data, orderNo: `RS-${randomCode(6)}` },
            select: { ...orderPublicSelect, accessKey: true },
          });
        } catch (err) {
          const dup = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
          if (!dup || attempt >= 3) throw err;
        }
      }
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15_000 },
  );

  if (user) await clearCart(user.id);
  if (order.paymentMethod === 'COD') void sendOrderConfirmation(order);
  return order;
}

/** Owner, admin, or anyone holding the order's access key. */
export async function getOrderForViewer(id: string, viewer: { user?: AuthUser; key?: string }) {
  const order = await prisma.order.findUnique({ where: { id }, select: { ...orderPublicSelect, userId: true, accessKey: true } });
  if (!order) throw ApiError.notFound('Order not found');
  const isOwner = !!viewer.user && order.userId === viewer.user.id;
  const isAdmin = viewer.user?.role === 'ADMIN';
  const keyOk =
    !!viewer.key &&
    viewer.key.length === order.accessKey.length &&
    crypto.timingSafeEqual(Buffer.from(viewer.key), Buffer.from(order.accessKey));
  // 404 rather than 403 so order ids cannot be probed
  if (!isOwner && !isAdmin && !keyOk) throw ApiError.notFound('Order not found');
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { userId, ...rest } = order;
  return rest;
}

export function listMyOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    select: { ...orderPublicSelect, accessKey: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}
