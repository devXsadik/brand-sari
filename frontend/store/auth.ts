'use client';

import { create } from 'zustand';
import type { User } from '@/types';

type Status = 'loading' | 'authed' | 'guest';

/**
 * Non-secret hint that this browser has signed in before, so guests skip
 * /auth/me + /auth/refresh (which would 401 and count against the auth rate limit).
 */
export const SESSION_HINT = 'resham:session';
export const hasSessionHint = () => {
  try {
    return localStorage.getItem(SESSION_HINT) === '1';
  } catch {
    return false;
  }
};

interface AuthState {
  user: User | null;
  status: Status;
  setUser: (user: User | null) => void;
}

/** Not persisted: the httpOnly cookies are the session; this mirrors /auth/me. */
export const useAuth = create<AuthState>((set) => ({
  user: null,
  status: 'loading',
  setUser: (user) => {
    try {
      if (user) localStorage.setItem(SESSION_HINT, '1');
      else localStorage.removeItem(SESSION_HINT);
    } catch {}
    set({ user, status: user ? 'authed' : 'guest' });
  },
}));
