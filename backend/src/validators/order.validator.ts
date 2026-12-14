import { z } from 'zod';
import { bdPhone } from './lead.validator';
import { DISTRICTS } from '../utils/districts';

const cuid = z.string().trim().min(1).max(40);

/** look:<slug> or weave:<id>-<id>-<id> ('' = not bundled) */
export const bundleId = z
  .string()
  .trim()
  .max(200)
  .regex(/^((look|weave):[a-z0-9-]+)?$/, 'Invalid bundle')
  .default('');

export const lineSchema = z.object({
  productId: cuid,
  quantity: z.coerce.number().int().min(1).max(10),
  bundleId,
});

export const linesSchema = z.array(lineSchema).min(1, 'Your bag is empty').max(40);

export const quoteSchema = z.object({
  items: linesSchema,
  district: z.enum(DISTRICTS).optional(),
});

export const createOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, 'Enter your full name').max(80),
    phone: bdPhone,
    email: z.string().trim().toLowerCase().email('Enter a valid email').max(120).optional().or(z.literal('').transform(() => undefined)),
    address: z.string().trim().min(8, 'Add house, road and area').max(240),
    area: z.string().trim().max(80).optional(),
    district: z.enum(DISTRICTS, { errorMap: () => ({ message: 'Choose your district' }) }),
    notes: z.string().trim().max(500).optional(),
  }),
  items: linesSchema,
  paymentMethod: z.enum(['SSLCOMMERZ', 'COD']),
  /** the total the customer saw; if the server total differs the order is refused, never silently changed */
  expectedTotal: z.coerce.number().int().min(0).optional(),
});

export const orderAccessSchema = z.object({ key: z.string().max(40).optional() });
export const orderIdParam = z.object({ id: cuid });
export const initPaymentSchema = z.object({ orderId: cuid, key: z.string().max(40).optional() });

export type LineInput = z.infer<typeof lineSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
