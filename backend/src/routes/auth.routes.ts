import { Router } from 'express';
import { validate } from '../middlewares/validate';
import { requireAuth } from '../middlewares/auth';
import { authLimiter } from '../middlewares/limiters';
import { addressSchema, idParam, loginSchema, profileSchema, registerSchema } from '../validators/auth.validator';
import * as c from '../controllers/auth.controller';

const router = Router();

router.post('/auth/register', authLimiter, validate({ body: registerSchema }), c.register);
router.post('/auth/login', authLimiter, validate({ body: loginSchema }), c.login);
router.post('/auth/refresh', authLimiter, c.refresh);
router.post('/auth/logout', c.logout);
router.get('/auth/me', requireAuth, c.me);
router.patch('/auth/me', requireAuth, validate({ body: profileSchema }), c.updateMe);

router.get('/account/addresses', requireAuth, c.listAddresses);
router.post('/account/addresses', requireAuth, validate({ body: addressSchema }), c.createAddress);
router.patch('/account/addresses/:id', requireAuth, validate({ params: idParam, body: addressSchema.partial() }), c.updateAddress);
router.delete('/account/addresses/:id', requireAuth, validate({ params: idParam }), c.deleteAddress);

export default router;
