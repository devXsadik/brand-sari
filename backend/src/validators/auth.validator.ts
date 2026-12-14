import { z } from 'zod';
import { bdPhone } from './lead.validator';

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(120);

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  email,
  phone: bdPhone.optional(),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .max(72, 'Use at most 72 characters') // bcrypt limit
    .regex(/[A-Za-z]/, 'Include a letter')
    .regex(/\d/, 'Include a number'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(72),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: bdPhone.nullable().optional(),
});

export const addressSchema = z.object({
  label: z.string().trim().max(30).optional(),
  name: z.string().trim().min(2).max(80),
  phone: bdPhone,
  line1: z.string().trim().min(5, 'Add house, road and area').max(200),
  area: z.string().trim().max(80).optional(),
  district: z.string().trim().min(2).max(40),
  isDefault: z.boolean().optional(),
});

export const idParam = z.object({ id: z.string().min(1).max(40) });

export type RegisterInput = z.infer<typeof registerSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
