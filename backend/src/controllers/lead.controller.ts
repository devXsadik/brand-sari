import { prisma } from '../config/db';
import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/response';
import type { z } from 'zod';
import type { bridalRequestSchema, newsletterSchema } from '../validators/lead.validator';

export const createBridalRequest = asyncHandler(async (req, res) => {
  const body = req.body as z.infer<typeof bridalRequestSchema>;
  const created = await prisma.bridalRequest.create({ data: body, select: { id: true, createdAt: true } });
  ok(res, created, 'Thank you — our bridal stylist will call you within a day.', 201);
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body as z.infer<typeof newsletterSchema>;
  // idempotent: re-subscribing is not an error, and we don't reveal whether the email existed
  await prisma.newsletterSubscriber.upsert({ where: { email }, update: {}, create: { email } });
  ok(res, null, 'You are on the list.', 201);
});
