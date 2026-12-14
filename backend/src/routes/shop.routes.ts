import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate';
import { optionalAuth, requireAuth } from '../middlewares/auth';
import { orderLimiter } from '../middlewares/limiters';
import {
  createOrderSchema,
  initPaymentSchema,
  lineSchema,
  orderAccessSchema,
  orderIdParam,
  quoteSchema,
} from '../validators/order.validator';
import * as c from '../controllers/shop.controller';

const router = Router();

const cartItems = z.object({ items: z.array(lineSchema).max(40) });
const productIds = z.object({ productIds: z.array(z.string().min(1).max(40)).max(100) });
const itemParam = z.object({ id: z.string().min(1).max(40) });
const productParam = z.object({ productId: z.string().min(1).max(40) });

// cart (signed in)
router.get('/cart', requireAuth, c.getCart);
router.post('/cart', requireAuth, validate({ body: lineSchema }), c.addToCart);
router.put('/cart', requireAuth, validate({ body: cartItems }), c.replaceCart);
router.post('/cart/merge', requireAuth, validate({ body: cartItems }), c.mergeCart);
router.patch('/cart/:id', requireAuth, validate({ params: itemParam, body: z.object({ quantity: z.coerce.number().int().min(0).max(10) }) }), c.updateCartItem);
router.delete('/cart/:id', requireAuth, validate({ params: itemParam }), c.removeCartItem);
router.delete('/cart', requireAuth, c.clearCart);

// wishlist (signed in)
router.get('/wishlist', requireAuth, c.getWishlist);
router.post('/wishlist', requireAuth, validate({ body: productIds }), c.addWish);
router.put('/wishlist', requireAuth, validate({ body: productIds }), c.replaceWishlist);
router.delete('/wishlist/:productId', requireAuth, validate({ params: productParam }), c.removeWish);

// orders (guests welcome)
router.post('/orders/quote', validate({ body: quoteSchema }), c.quote);
router.post('/orders', orderLimiter, optionalAuth, validate({ body: createOrderSchema }), c.createOrder);
router.get('/orders/my', requireAuth, c.myOrders);
router.get('/orders/:id', optionalAuth, validate({ params: orderIdParam, query: orderAccessSchema }), c.getOrder);

// payments
router.post('/payments/sslcommerz/init', orderLimiter, optionalAuth, validate({ body: initPaymentSchema }), c.initPayment);
router.post('/payments/sslcommerz/success', c.paymentSuccess);
router.post('/payments/sslcommerz/fail', c.paymentFail);
router.post('/payments/sslcommerz/cancel', c.paymentCancel);
router.post('/payments/sslcommerz/ipn', c.paymentIpn);
router.get('/payments/sslcommerz/mock', c.mockGateway);

export default router;
