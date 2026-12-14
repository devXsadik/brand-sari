import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { ACCESS_COOKIE, verifyAccess } from '../utils/tokens';

export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function readToken(req: Request): string | undefined {
  const cookie = req.cookies?.[ACCESS_COOKIE] as string | undefined;
  if (cookie) return cookie;
  const h = req.headers.authorization;
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
}

/** Attaches req.user when a valid access token is present; never rejects. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  if (token) {
    try {
      const p = verifyAccess(token);
      req.user = { id: p.sub, role: p.role };
    } catch {
      /* expired or invalid: treat as guest */
    }
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) return next(ApiError.unauthorized('Please sign in'));
  try {
    const p = verifyAccess(token);
    req.user = { id: p.sub, role: p.role };
    next();
  } catch {
    next(ApiError.unauthorized('Session expired'));
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    if (req.user?.role !== 'ADMIN') return next(ApiError.forbidden('Admins only'));
    next();
  });
}

/**
 * CSRF guard for cookie-authenticated writes: browsers only send a custom header
 * from an origin CORS allows, so a cross-site form post cannot carry it.
 * SSLCommerz callbacks are exempt (they are verified with the validation API instead).
 */
export function requireClientHeader(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.path.startsWith('/payments/sslcommerz/') && !req.path.endsWith('/init')) return next();
  if (req.get('x-resham-client') !== 'web') return next(ApiError.forbidden('Missing client header'));
  next();
}
