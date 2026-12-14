import { z } from 'zod';

/** Bangladeshi mobile: 01XXXXXXXXX (11 digits, operator digit 3–9). Accepts +880/880 prefixes. */
export const bdPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, '').replace(/^\+?880/, '0'))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Enter a valid Bangladeshi mobile number (01XXXXXXXXX)'));

export const bridalRequestSchema = z.object({
  name: z.string().trim().min(2, 'Please tell us your name').max(80),
  phone: bdPhone,
  weddingDate: z.coerce
    .date()
    .refine((d) => d.getTime() >= new Date().setHours(0, 0, 0, 0), 'Wedding date should be in the future')
    .optional(),
  budget: z.enum(['UNDER_50K', '50K_1L', '1L_2L', 'ABOVE_2L']).optional(),
  message: z.string().trim().max(1000).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
});
