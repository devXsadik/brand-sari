import { Router } from 'express';
import catalogRoutes from './catalog.routes';
import leadRoutes from './lead.routes';
import authRoutes from './auth.routes';
import shopRoutes from './shop.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() }, message: 'OK' });
});

router.use('/', catalogRoutes);
router.use('/', leadRoutes);
router.use('/', authRoutes);
router.use('/', shopRoutes); // cart, wishlist, orders, payments
router.use('/admin', adminRoutes); // auth + ADMIN role

export default router;
