import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/response';
import { sslcommerz } from '../config/sslcommerz';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import * as cart from '../services/cart.service';
import * as orders from '../services/order.service';
import * as payments from '../services/payment.service';
import { priceLines } from '../services/pricing.service';

/* ---------------------------------------------------------------- cart */

export const getCart = asyncHandler(async (req, res) => ok(res, await cart.getCart(req.user!.id)));
export const addToCart = asyncHandler(async (req, res) => ok(res, await cart.addItem(req.user!.id, req.body), 'Added to bag', 201));
export const replaceCart = asyncHandler(async (req, res) => ok(res, await cart.replaceCart(req.user!.id, req.body.items), 'Bag saved'));
export const mergeCart = asyncHandler(async (req, res) => ok(res, await cart.mergeCart(req.user!.id, req.body.items), 'Bag merged'));
export const updateCartItem = asyncHandler(async (req, res) =>
  ok(res, await cart.setQuantity(req.user!.id, req.params.id, req.body.quantity), 'Bag updated'),
);
export const removeCartItem = asyncHandler(async (req, res) => ok(res, await cart.removeItem(req.user!.id, req.params.id), 'Removed'));
export const clearCart = asyncHandler(async (req, res) => {
  await cart.clearCart(req.user!.id);
  ok(res, [], 'Bag cleared');
});

/* ---------------------------------------------------------------- wishlist */

export const getWishlist = asyncHandler(async (req, res) => ok(res, await cart.getWishlist(req.user!.id)));
export const addWish = asyncHandler(async (req, res) => ok(res, await cart.addWish(req.user!.id, req.body.productIds), 'Saved', 201));
export const replaceWishlist = asyncHandler(async (req, res) => ok(res, await cart.replaceWishlist(req.user!.id, req.body.productIds), 'Saved'));
export const removeWish = asyncHandler(async (req, res) => ok(res, await cart.removeWish(req.user!.id, req.params.productId), 'Removed'));

/* ---------------------------------------------------------------- orders */

export const quote = asyncHandler(async (req, res) => ok(res, await priceLines(req.body.items, req.body.district)));

export const createOrder = asyncHandler(async (req, res) => {
  const order = await orders.createOrder(req.body, req.user);
  ok(res, order, order.paymentMethod === 'COD' ? 'Order placed' : 'Order created — continue to payment', 201);
});

export const myOrders = asyncHandler(async (req, res) => ok(res, await orders.listMyOrders(req.user!.id)));

export const getOrder = asyncHandler(async (req, res) => {
  ok(res, await orders.getOrderForViewer(req.params.id, { user: req.user, key: req.query.key as string | undefined }));
});

/* ---------------------------------------------------------------- payments */

export const initPayment = asyncHandler(async (req, res) => {
  ok(res, await payments.initPayment(req.body.orderId, { user: req.user, key: req.body.key }), 'Redirecting to payment');
});

const bodyOf = (b: unknown) => (b && typeof b === 'object' ? (b as Record<string, string | undefined>) : {});

export const paymentSuccess = asyncHandler(async (req, res) => {
  res.redirect(303, payments.clientOrderUrl(await payments.confirmPayment(bodyOf(req.body))));
});
export const paymentFail = asyncHandler(async (req, res) => {
  res.redirect(303, payments.clientOrderUrl(await payments.failPayment(bodyOf(req.body), 'failed')));
});
export const paymentCancel = asyncHandler(async (req, res) => {
  res.redirect(303, payments.clientOrderUrl(await payments.failPayment(bodyOf(req.body), 'cancelled')));
});
export const paymentIpn = asyncHandler(async (req, res) => {
  const out = await payments.confirmPayment(bodyOf(req.body));
  ok(res, { result: out.result }, 'IPN received');
});

export const mockGateway = asyncHandler(async (req, res) => {
  if (!sslcommerz.mock) throw ApiError.notFound();
  // the form posts here, then we redirect to the client: both must be allowed by form-action
  res.setHeader('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; form-action 'self' ${env.CLIENT_URL}`);
  res.type('html').send(await payments.mockGatewayPage(String(req.query.tran_id ?? '')));
});
