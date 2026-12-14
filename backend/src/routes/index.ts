import { Router } from 'express';
import catalogRoutes from './catalog.routes';
import leadRoutes from './lead.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() }, message: 'OK' });
});

router.use('/', catalogRoutes);
router.use('/', leadRoutes);
// Phase 3: auth, cart, wishlist, orders, payments
// Phase 4: admin

export default router;
