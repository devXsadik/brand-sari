import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env, isProd } from './config/env';
import routes from './routes';
import { errorHandler, notFound } from './middlewares/error';
import { requireClientHeader } from './middlewares/auth';
import { UPLOAD_DIR } from './services/upload.service';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true })); // SSLCommerz posts form-encoded
  app.use(cookieParser());
  app.use(morgan(isProd ? 'combined' : 'dev'));

  app.use(
    '/api/v1',
    rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }),
    requireClientHeader,
    routes,
  );

  // local uploads (dev fallback when Cloudinary is not configured)
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true, fallthrough: false }));

  app.get('/', (_req, res) => {
    res.json({ success: true, data: { name: 'RESHAM API', version: 'v1' }, message: 'OK' });
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
