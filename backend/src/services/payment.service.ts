import crypto from 'node:crypto';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { sslcommerz } from '../config/sslcommerz';
import { ApiError } from '../utils/ApiError';
import type { AuthUser } from '../middlewares/auth';
import { getOrderForViewer, deductStock } from './order.service';
import { clearCart } from './cart.service';
import { sendOrderConfirmation } from './mail.service';
import type { PricedLine } from './pricing.service';

const newTranId = () => `RSM${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

/** Start (or retry) an online payment and return the gateway URL. */
export async function initPayment(orderId: string, viewer: { user?: AuthUser; key?: string }) {
  const visible = await getOrderForViewer(orderId, viewer); // access check
  if (visible.paymentMethod !== 'SSLCOMMERZ') throw ApiError.badRequest('This order is cash on delivery');
  if (visible.paymentStatus === 'PAID') throw ApiError.badRequest('This order is already paid');
  if (visible.status === 'CANCELLED') throw ApiError.badRequest('This order was cancelled');

  const tranId = newTranId();
  const order = await prisma.order.update({ where: { id: orderId }, data: { tranId, paymentStatus: 'UNPAID' } });

  if (sslcommerz.mock) {
    return { url: `${sslcommerz.callbackBase}/mock?tran_id=${tranId}`, tranId, mock: true };
  }

  const items = order.items as unknown as PricedLine[];
  const body = new URLSearchParams({
    store_id: sslcommerz.storeId,
    store_passwd: sslcommerz.storePassword,
    total_amount: order.total.toFixed(2),
    currency: 'BDT',
    tran_id: tranId,
    success_url: `${sslcommerz.callbackBase}/success`,
    fail_url: `${sslcommerz.callbackBase}/fail`,
    cancel_url: `${sslcommerz.callbackBase}/cancel`,
    ipn_url: `${sslcommerz.callbackBase}/ipn`,
    cus_name: order.customerName,
    cus_email: order.email ?? 'customer@resham.test',
    cus_add1: order.address,
    cus_city: order.district,
    cus_country: 'Bangladesh',
    cus_phone: order.phone,
    shipping_method: 'Courier',
    ship_name: order.customerName,
    ship_add1: order.address,
    ship_city: order.district,
    ship_postcode: '1000',
    ship_country: 'Bangladesh',
    num_of_item: String(items.reduce((n, i) => n + i.quantity, 0)),
    product_name: items.map((i) => i.name).join(', ').slice(0, 250),
    product_category: 'Saree',
    product_profile: 'physical-goods',
    value_a: order.id,
  });

  const res = await fetch(`${sslcommerz.base}/gwprocess/v4/api.php`, { method: 'POST', body });
  const json = (await res.json().catch(() => ({}))) as { status?: string; GatewayPageURL?: string; failedreason?: string };
  if (json.status !== 'SUCCESS' || !json.GatewayPageURL) {
    console.error('✗ SSLCommerz init failed', json.failedreason ?? res.status);
    throw new ApiError(502, 'The payment gateway is not responding. Please try again or choose cash on delivery.');
  }
  return { url: json.GatewayPageURL, tranId, mock: false };
}

interface Validation {
  status: string; // VALID | VALIDATED | INVALID_TRANSACTION
  tran_id: string;
  amount: string;
  currency: string;
}

/** Ask SSLCommerz whether val_id is a real, completed payment. */
async function validate(valId: string, tranId: string): Promise<Validation | null> {
  if (sslcommerz.mock) {
    if (valId !== `MOCK-${tranId}`) return null;
    const o = await prisma.order.findUnique({ where: { tranId }, select: { total: true } });
    return o ? { status: 'VALID', tran_id: tranId, amount: o.total.toFixed(2), currency: 'BDT' } : null;
  }
  const qs = new URLSearchParams({ val_id: valId, store_id: sslcommerz.storeId, store_passwd: sslcommerz.storePassword, v: '1', format: 'json' });
  const res = await fetch(`${sslcommerz.base}/validator/api/validationserverAPI.php?${qs}`);
  if (!res.ok) return null;
  return (await res.json().catch(() => null)) as Validation | null;
}

export type CallbackOutcome = { orderId?: string; result: 'success' | 'failed' | 'cancelled' | 'invalid' };

/** success + ipn: validate, then mark paid exactly once (both may arrive, in any order). */
export async function confirmPayment(body: Record<string, string | undefined>): Promise<CallbackOutcome> {
  const tranId = body.tran_id;
  const valId = body.val_id;
  if (!tranId || !valId) return { result: 'invalid' };

  const order = await prisma.order.findUnique({ where: { tranId } });
  if (!order) return { result: 'invalid' };
  if (order.paymentStatus === 'PAID') return { orderId: order.id, result: 'success' };

  const v = await validate(valId, tranId);
  const valid =
    !!v &&
    (v.status === 'VALID' || v.status === 'VALIDATED') &&
    v.tran_id === tranId &&
    v.currency === 'BDT' &&
    Math.round(Number(v.amount)) === order.total;
  if (!valid) {
    // leave the order untouched: a forged callback must not be able to change it
    console.warn('✗ SSLCommerz validation rejected', { tranId, status: v?.status });
    return { orderId: order.id, result: 'failed' };
  }

  const paid = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, paymentStatus: { not: 'PAID' } },
      data: { paymentStatus: 'PAID', paidAt: new Date(), valId, status: 'CONFIRMED' },
    });
    if (!count) return null; // the other callback got here first
    if (!order.stockDeducted) {
      const short = await deductStock(tx, order.items as unknown as PricedLine[]);
      await tx.order.update({
        where: { id: order.id },
        data: {
          stockDeducted: true,
          ...(short.length
            ? { status: 'PENDING', notes: [order.notes, `Paid but short on stock: ${short.join(', ')}`].filter(Boolean).join('\n') }
            : {}),
        },
      });
    }
    return tx.order.findUnique({ where: { id: order.id } });
  });

  if (paid) {
    if (paid.userId) await clearCart(paid.userId);
    void sendOrderConfirmation(paid);
  }
  return { orderId: order.id, result: 'success' };
}

export async function failPayment(body: Record<string, string | undefined>, kind: 'failed' | 'cancelled'): Promise<CallbackOutcome> {
  const order = body.tran_id ? await prisma.order.findUnique({ where: { tranId: body.tran_id }, select: { id: true } }) : null;
  if (!order) return { result: 'invalid' };
  if (kind === 'failed') {
    await prisma.order.updateMany({ where: { id: order.id, paymentStatus: { not: 'PAID' } }, data: { paymentStatus: 'FAILED' } });
  }
  return { orderId: order.id, result: kind };
}

export const clientOrderUrl = (o: CallbackOutcome) =>
  o.orderId ? `${env.CLIENT_URL}/order/${o.orderId}?payment=${o.result}` : `${env.CLIENT_URL}/checkout?payment=invalid`;

/** Development-only stand-in for the hosted payment page. */
export async function mockGatewayPage(tranId: string) {
  const order = await prisma.order.findUnique({ where: { tranId }, select: { orderNo: true, total: true } });
  if (!order) throw ApiError.notFound('Unknown transaction');
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const form = (action: string, label: string, bg: string, extra = '') =>
    `<form method="post" action="${sslcommerz.callbackBase}/${action}">
      <input type="hidden" name="tran_id" value="${esc(tranId)}"><input type="hidden" name="val_id" value="MOCK-${esc(tranId)}">
      <input type="hidden" name="amount" value="${order.total.toFixed(2)}"><input type="hidden" name="currency" value="BDT">${extra}
      <button style="width:100%;padding:14px;border:0;border-radius:999px;background:${bg};color:#fff;font-size:15px;cursor:pointer">${label}</button></form>`;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mock payment</title></head>
  <body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#eef1f6;font-family:system-ui,sans-serif">
  <main style="width:min(380px,92vw);background:#fff;border-radius:20px;padding:28px;box-shadow:0 20px 50px -20px rgba(0,0,0,.25)">
  <p style="margin:0;color:#b45309;font-size:12px;font-weight:700;letter-spacing:.12em">DEVELOPMENT MOCK — NOT A REAL PAYMENT</p>
  <h1 style="margin:10px 0 4px;font-size:20px">SSLCommerz sandbox</h1>
  <p style="margin:0 0 20px;color:#555">Order ${esc(order.orderNo)} · <b>৳${order.total.toLocaleString('en-IN')}</b></p>
  <div style="display:grid;gap:10px">${form('success', 'Pay now (success)', '#15803d', '<input type="hidden" name="status" value="VALID">')}
  ${form('fail', 'Simulate failure', '#b91c1c', '<input type="hidden" name="status" value="FAILED">')}
  ${form('cancel', 'Cancel', '#6b7280', '<input type="hidden" name="status" value="CANCELLED">')}</div>
  </main></body></html>`;
}
