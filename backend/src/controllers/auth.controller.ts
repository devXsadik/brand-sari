import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/response';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies, verifyRefresh } from '../utils/tokens';
import * as auth from '../services/auth.service';

export const register = asyncHandler(async (req, res) => {
  const { tokenVersion, ...user } = await auth.register(req.body);
  setAuthCookies(res, { ...user, tokenVersion });
  ok(res, user, `Welcome to RESHAM, ${user.name.split(' ')[0]}.`, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { tokenVersion, ...user } = await auth.login(req.body.email, req.body.password);
  setAuthCookies(res, { ...user, tokenVersion });
  ok(res, user, 'Signed in');
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    const { tokenVersion, ...user } = await auth.refresh(req.cookies?.[REFRESH_COOKIE]);
    setAuthCookies(res, { ...user, tokenVersion }); // rotate both
    ok(res, user, 'Refreshed');
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
  if (token) {
    try {
      await auth.revokeSessions(verifyRefresh(token).sub);
    } catch {
      /* already invalid */
    }
  }
  clearAuthCookies(res);
  ok(res, null, 'Signed out');
});

export const me = asyncHandler(async (req, res) => {
  ok(res, await auth.me(req.user!.id));
});

export const updateMe = asyncHandler(async (req, res) => {
  ok(res, await auth.updateProfile(req.user!.id, req.body), 'Profile saved');
});

export const listAddresses = asyncHandler(async (req, res) => {
  ok(res, await auth.listAddresses(req.user!.id));
});

export const createAddress = asyncHandler(async (req, res) => {
  ok(res, await auth.createAddress(req.user!.id, req.body), 'Address saved', 201);
});

export const updateAddress = asyncHandler(async (req, res) => {
  ok(res, await auth.updateAddress(req.user!.id, req.params.id, req.body), 'Address updated');
});

export const deleteAddress = asyncHandler(async (req, res) => {
  await auth.deleteAddress(req.user!.id, req.params.id);
  ok(res, null, 'Address removed');
});
