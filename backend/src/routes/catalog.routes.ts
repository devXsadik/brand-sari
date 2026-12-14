import { Router } from 'express';
import * as c from '../controllers/catalog.controller';
import { validate } from '../middlewares/validate';
import { productQuerySchema, slugParamSchema } from '../validators/product.validator';

const router = Router();

router.get('/categories', c.getCategories);
router.get('/products', validate({ query: productQuerySchema }), c.getProducts);
router.get('/products/facets', c.getProductFacets);
router.get('/products/filters', c.getShopFilters);
router.get('/products/:slug', validate({ params: slugParamSchema }), c.getProduct);
router.get('/products/:slug/related', validate({ params: slugParamSchema }), c.getRelated);
router.get('/looks', c.getLooks);
router.get('/looks/:slug', validate({ params: slugParamSchema }), c.getLook);
router.get('/stories', c.getStories);
router.get('/muse', c.getMuse);
router.get('/marquee', c.getMarquee);
router.get('/testimonials', c.getTestimonials);
router.get('/weave-offer', c.getWeaveOffer);

export default router;
