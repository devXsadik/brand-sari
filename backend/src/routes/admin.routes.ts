import { Router } from 'express';
import type { AnyZodObject, ZodEffects } from 'zod';
import * as c from '../controllers/admin.controller';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { uploadOne } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import * as v from '../validators/admin.validator';
import type { SimpleResource } from '../services/admin.service';

const router = Router();
router.use(requireAuth, requireAdmin);

const params = validate({ params: v.idParam });
const body = (schema: AnyZodObject | ZodEffects<AnyZodObject>) => validate({ body: schema as AnyZodObject });

router.get('/stats', c.stats);
router.post('/upload', uploadOne, c.upload);

router.get('/orders', validate({ query: v.orderListQuery }), c.listOrders);
router.get('/orders/:id', params, c.getOrder);
router.patch('/orders/:id/status', params, body(v.orderStatusSchema), c.setOrderStatus);

router.get('/customers', validate({ query: v.listQuery }), c.listCustomers);

router.get('/products', validate({ query: v.listQuery }), c.listProducts);
router.post('/products', body(v.productSchema), c.createProduct);
router.get('/products/:id', params, c.getProduct);
router.put('/products/:id', params, body(v.productSchema), c.updateProduct);
router.delete('/products/:id', params, c.deleteProduct);

router.get('/looks', c.listLooks);
router.post('/looks', body(v.lookSchema), c.createLook);
router.get('/looks/:id', params, c.getLook);
router.put('/looks/:id', params, body(v.lookSchema), c.updateLook);
router.delete('/looks/:id', params, c.deleteLook);

const SIMPLE: [SimpleResource, AnyZodObject][] = [
  ['categories', v.categorySchema],
  ['stories', v.storySchema],
  ['muse', v.museSchema],
  ['marquee', v.marqueeSchema],
  ['testimonials', v.testimonialSchema],
];
for (const [name, schema] of SIMPLE) {
  const h = c.simpleHandlers(name);
  router.get(`/${name}`, h.list);
  router.post(`/${name}`, body(schema), h.create);
  router.put(`/${name}/:id`, params, body(schema), h.update);
  router.delete(`/${name}/:id`, params, h.remove);
}

router.get('/weave-offer', c.getWeave);
router.put('/weave-offer', body(v.weaveOfferSchema), c.saveWeave);

router.get('/bridal-requests', c.listBridal);
router.patch('/bridal-requests/:id', params, body(v.bridalUpdateSchema), c.setBridal);
router.get('/subscribers', c.listSubscribers);

export default router;
