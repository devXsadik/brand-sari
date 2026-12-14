import { Router } from 'express';
import { validate } from '../middlewares/validate';
import { formLimiter } from '../middlewares/limiters';
import { bridalRequestSchema, newsletterSchema } from '../validators/lead.validator';
import { createBridalRequest, subscribeNewsletter } from '../controllers/lead.controller';

const router = Router();

router.post('/bridal-requests', formLimiter, validate({ body: bridalRequestSchema }), createBridalRequest);
router.post('/newsletter', formLimiter, validate({ body: newsletterSchema }), subscribeNewsletter);

export default router;
