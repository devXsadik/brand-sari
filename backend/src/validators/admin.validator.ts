import { z } from 'zod';

const text = (max = 200) => z.string().trim().min(1, 'Required').max(max);
const optText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
export const mediaUrl = z
  .string()
  .trim()
  .max(1000)
  .regex(/^(https?:\/\/|\/)/, 'Upload a file or paste a full URL');
const optMedia = mediaUrl.optional().nullable().or(z.literal('').transform(() => null));
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only');
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #8c1626');
const sortOrder = z.coerce.number().int().min(-9999).max(9999).default(0);
const money = z.coerce.number().int('Whole taka only').min(0).max(10_000_000);

export const idParam = z.object({ id: z.string().min(1).max(40) });

export const productSchema = z
  .object({
    name: text(120),
    slug: slug.optional().or(z.literal('').transform(() => undefined)),
    type: z.enum(['SAREE', 'LEHENGA', 'BLOUSE', 'JEWELLERY', 'ACCESSORY']),
    categoryId: z.string().max(40).optional().nullable().or(z.literal('').transform(() => null)),
    fabric: optText(80),
    description: text(4000),
    price: money,
    comparePrice: money.optional().nullable().or(z.literal('').transform(() => null)),
    stock: z.coerce.number().int().min(0).max(100_000),
    colors: z.array(text(40)).max(12).default([]),
    cardColor: hex.optional().nullable().or(z.literal('').transform(() => null)),
    images: z.array(mediaUrl).max(12).default([]),
    cutoutImage: optMedia,
    hangerImage: optMedia,
    fabricTexture: optMedia,
    tags: z.array(text(40)).max(20).default([]),
    isBridal: z.boolean().default(false),
    published: z.boolean().default(true),
    sortOrder,
  })
  .refine((p) => p.comparePrice == null || p.comparePrice > p.price, {
    path: ['comparePrice'],
    message: 'Compare-at price must be higher than the price',
  });

export const categorySchema = z.object({ name: text(60), slug: slug.optional().or(z.literal('').transform(() => undefined)), sortOrder });

export const lookSchema = z.object({
  name: text(80),
  slug: slug.optional().or(z.literal('').transform(() => undefined)),
  modelImage: mediaUrl,
  description: optText(1000),
  sortOrder,
  productIds: z.array(z.string().min(1).max(40)).max(12).default([]),
});

export const storySchema = z.object({
  title: text(80),
  subtitle: optText(120),
  fabricLabel: optText(60),
  description: optText(1000),
  mediaUrl,
  mediaType: z.enum(['IMAGE', 'VIDEO']).default('IMAGE'),
  posterUrl: optMedia,
  productId: z.string().max(40).optional().nullable().or(z.literal('').transform(() => null)),
  sortOrder,
  active: z.boolean().default(true),
});

export const museSchema = z.object({
  type: z.enum(['IMAGE', 'VIDEO']),
  url: mediaUrl,
  posterUrl: optMedia,
  alt: optText(160),
  column: z.coerce.number().int().min(0).max(2),
  sortOrder,
});

export const marqueeSchema = z.object({ label: text(30), text: text(120), sortOrder });

export const testimonialSchema = z.object({
  quote: text(400),
  name: text(60),
  detail: optText(120),
  sortOrder,
  active: z.boolean().default(true),
});

export const weaveOfferSchema = z.object({
  requiredCount: z.coerce.number().int().min(2).max(6),
  discountPercent: z.coerce.number().int().min(1).max(50),
  active: z.boolean(),
});

export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  notify: z.boolean().default(true),
});

export const orderListQuery = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  payment: z.enum(['UNPAID', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  method: z.enum(['SSLCOMMERZ', 'COD']).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const bridalUpdateSchema = z.object({ handled: z.boolean() });
