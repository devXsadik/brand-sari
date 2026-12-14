import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middlewares/validate';
import { bridalRequestSchema, newsletterSchema } from '../validators/lead.validator';
import { createBridalRequest, subscribeNewsletter } from '../controllers/lead.controller';

const router = Router();

// form posts: 10 per 15 minutes per IP
const formLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, data: null, message: 'Too many requests, please try again later.' },
});

router.post('/bridal-requests', formLimiter, validate({ body: bridalRequestSchema }), createBridalRequest);
router.post('/newsletter', formLimiter, validate({ body: newsletterSchema }), subscribeNewsletter);

export default router;
