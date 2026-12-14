import { z } from 'zod';

const boolish = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

export const productQuerySchema = z.object({
  category: z.string().trim().optional(), // category slug
  type: z.enum(['SAREE', 'LEHENGA', 'BLOUSE', 'JEWELLERY', 'ACCESSORY']).optional(),
  fabric: z.string().trim().optional(),
  color: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  q: z.string().trim().max(100).optional(),
  bridal: boolish.optional(),
  hasCutout: boolish.optional(),
  hasTexture: boolish.optional(),
  hasHanger: boolish.optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['featured', 'newest', 'price-asc', 'price-desc']).default('featured'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
});

export type ProductQuery = z.infer<typeof productQuerySchema>;

export const slugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Invalid slug'),
});
