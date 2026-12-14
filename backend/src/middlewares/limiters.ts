import rateLimit from 'express-rate-limit';

const make = (windowMs: number, limit: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, data: null, message },
  });

/** login / register / refresh: 20 per 15 minutes per IP */
export const authLimiter = make(15 * 60_000, 20, 'Too many attempts. Please wait a few minutes and try again.');

/** placing orders and starting payments: 15 per 10 minutes per IP */
export const orderLimiter = make(10 * 60_000, 15, 'Too many orders from this connection. Please try again shortly.');

/** public forms (bridal, newsletter): 10 per 15 minutes per IP */
export const formLimiter = make(15 * 60_000, 10, 'Too many requests, please try again later.');
