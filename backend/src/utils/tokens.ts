import jwt, { type SignOptions } from 'jsonwebtoken';
import type { CookieOptions, Response } from 'express';
import type { Role } from '@prisma/client';
import { env, isProd } from '../config/env';

export const ACCESS_COOKIE = 'resham_at';
export const REFRESH_COOKIE = 'resham_rt';
const REFRESH_PATH = '/api/v1/auth';

export interface AccessPayload {
  sub: string;
  role: Role;
}
export interface RefreshPayload {
  sub: string;
  v: number; // must equal User.tokenVersion
}

export const signAccess = (p: AccessPayload) =>
  jwt.sign(p, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES as SignOptions['expiresIn'] });

export const signRefresh = (p: RefreshPayload) =>
  jwt.sign(p, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES as SignOptions['expiresIn'] });

export const verifyAccess = (t: string) => jwt.verify(t, env.JWT_ACCESS_SECRET) as AccessPayload & jwt.JwtPayload;
export const verifyRefresh = (t: string) => jwt.verify(t, env.JWT_REFRESH_SECRET) as RefreshPayload & jwt.JwtPayload;

const base = (): CookieOptions => ({
  httpOnly: true,
  secure: isProd || env.COOKIE_SAMESITE === 'none',
  sameSite: env.COOKIE_SAMESITE,
});

/** Convert '15m' / '7d' / '3600' to milliseconds for cookie maxAge. */
function toMs(v: string) {
  const m = /^(\d+)\s*([smhd]?)$/.exec(v.trim());
  if (!m) return 15 * 60_000;
  const n = Number(m[1]);
  return n * ({ '': 1000, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const)[m[2] as '' | 's' | 'm' | 'h' | 'd'];
}

export function setAuthCookies(res: Response, user: { id: string; role: Role; tokenVersion: number }) {
  res.cookie(ACCESS_COOKIE, signAccess({ sub: user.id, role: user.role }), {
    ...base(),
    path: '/',
    maxAge: toMs(env.JWT_ACCESS_EXPIRES),
  });
  res.cookie(REFRESH_COOKIE, signRefresh({ sub: user.id, v: user.tokenVersion }), {
    ...base(),
    path: REFRESH_PATH, // only ever sent to /auth/*
    maxAge: toMs(env.JWT_REFRESH_EXPIRES),
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...base(), path: '/' });
  res.clearCookie(REFRESH_COOKIE, { ...base(), path: REFRESH_PATH });
}
