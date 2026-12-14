import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { verifyRefresh } from '../utils/tokens';
import type { AddressInput, RegisterInput } from '../validators/auth.validator';

const ROUNDS = 12;
// compared against when the email is unknown, so both paths take the same time
const DUMMY_HASH = bcrypt.hashSync('resham-timing-guard', ROUNDS);

export const publicUser = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  createdAt: true,
} as const;

export async function register(input: RegisterInput) {
  const exists = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (exists) throw new ApiError(409, 'An account with this email already exists', { email: ['Already registered — sign in instead'] });
  const passwordHash = await bcrypt.hash(input.password, ROUNDS);
  return prisma.user.create({
    data: { name: input.name, email: input.email, phone: input.phone, passwordHash },
    select: { ...publicUser, tokenVersion: true },
  });
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email }, select: { ...publicUser, tokenVersion: true, passwordHash: true } });
  const okPw = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !okPw) throw ApiError.unauthorized('Email or password is incorrect');
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safe } = user;
  return safe;
}

/** Validates the refresh token against the user's current tokenVersion. */
export async function refresh(token: string | undefined) {
  if (!token) throw ApiError.unauthorized('No session');
  let payload;
  try {
    payload = verifyRefresh(token);
  } catch {
    throw ApiError.unauthorized('Session expired');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { ...publicUser, tokenVersion: true } });
  if (!user || user.tokenVersion !== payload.v) throw ApiError.unauthorized('Session revoked');
  return user;
}

/** Revokes every refresh token the user holds (all devices). */
export async function revokeSessions(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } }).catch(() => undefined);
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUser });
  if (!user) throw ApiError.unauthorized('Account not found');
  return user;
}

export function updateProfile(userId: string, data: { name?: string; phone?: string | null }) {
  return prisma.user.update({ where: { id: userId }, data, select: publicUser });
}

/* ------------------------------------------------------------------ addresses */

export const listAddresses = (userId: string) =>
  prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });

export async function createAddress(userId: string, input: AddressInput) {
  return prisma.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    if (count >= 10) throw ApiError.badRequest('You can save up to 10 addresses');
    const isDefault = input.isDefault || count === 0;
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({ data: { ...input, isDefault, userId } });
  });
}

export async function updateAddress(userId: string, id: string, input: Partial<AddressInput>) {
  return prisma.$transaction(async (tx) => {
    const found = await tx.address.findFirst({ where: { id, userId }, select: { id: true } });
    if (!found) throw ApiError.notFound('Address not found');
    if (input.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.update({ where: { id }, data: input });
  });
}

export async function deleteAddress(userId: string, id: string) {
  const { count } = await prisma.address.deleteMany({ where: { id, userId } });
  if (!count) throw ApiError.notFound('Address not found');
  // keep one default if any remain
  const first = await prisma.address.findFirst({ where: { userId }, orderBy: { createdAt: 'asc' } });
  if (first && !(await prisma.address.count({ where: { userId, isDefault: true } }))) {
    await prisma.address.update({ where: { id: first.id }, data: { isDefault: true } });
  }
}
