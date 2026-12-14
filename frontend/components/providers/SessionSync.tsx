'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { apiStatus, fetchers, mutations, setSessionExpiredHandler } from '@/lib/api';
import { hasSessionHint, useAuth } from '@/store/auth';
import { useCart, toLineInputs } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

/** Clear everything personal from this device (sign-out or a dead session). */
export function forgetSession() {
  useAuth.getState().setUser(null);
  useCart.setState({ lines: [], ownerId: null });
  useWishlist.getState().clear();
}

/**
 * Keeps the local (persisted) bag and wishlist in step with the account:
 *  - on sign-in, a guest bag is merged into the saved one; the account's copy then wins
 *  - while signed in, local changes are pushed (debounced)
 * Guests never talk to the cart API.
 */
export function SessionSync() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const qc = useQueryClient();
  const syncing = useRef(false);

  // who am I? (the API refreshes an expired access token transparently)
  useEffect(() => {
    setSessionExpiredHandler(() => {
      // only a session that existed can expire; a guest's 401 must not touch their bag
      if (!useAuth.getState().user) return;
      forgetSession();
      qc.removeQueries({ queryKey: ['account'] });
    });
    if (!hasSessionHint()) {
      setUser(null);
      return;
    }
    fetchers
      .me()
      .then(setUser)
      .catch((err) => {
        if (apiStatus(err) !== 401) {
          // API unreachable: treat as guest for now but keep the hint and the saved bag
          useAuth.setState({ user: null, status: 'guest' });
          return;
        }
        setUser(null);
        // a bag that belonged to an account must not linger for the next person on this device
        if (useCart.getState().ownerId) useCart.setState({ lines: [], ownerId: null });
        if (useWishlist.getState().ownerId) useWishlist.getState().clear();
      });
  }, [setUser, qc]);

  // pull + merge once per signed-in user
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    syncing.current = true;
    (async () => {
      const cart = useCart.getState();
      const wish = useWishlist.getState();
      try {
        const [serverCart, serverWish] = await Promise.all([
          cart.ownerId === user.id || cart.lines.length === 0
            ? cart.ownerId === user.id && cart.lines.length
              ? mutations.replaceCart(toLineInputs(cart.lines)) // this device is the latest copy
              : mutations.getCart()
            : mutations.mergeCart(toLineInputs(cart.lines)), // guest bag → account
          wish.ownerId === user.id
            ? mutations.replaceWishlist(wish.items.map((i) => i.productId))
            : wish.items.length
              ? mutations.addWishlist(wish.items.map((i) => i.productId))
              : mutations.getWishlist(),
        ]);
        if (cancelled) return;
        useCart.getState().hydrate(serverCart, user.id);
        useWishlist.getState().hydrate(serverWish, user.id);
      } catch {
        /* offline: keep the local copy, try again next visit */
      } finally {
        syncing.current = false;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // push local edits while signed in
  useEffect(() => {
    if (!user) return;
    let cartTimer: ReturnType<typeof setTimeout> | undefined;
    let wishTimer: ReturnType<typeof setTimeout> | undefined;
    const unCart = useCart.subscribe((s, prev) => {
      if (syncing.current || s.lines === prev.lines || s.ownerId !== user.id) return;
      clearTimeout(cartTimer);
      cartTimer = setTimeout(() => mutations.replaceCart(toLineInputs(useCart.getState().lines)).catch(() => undefined), 600);
    });
    const unWish = useWishlist.subscribe((s, prev) => {
      if (syncing.current || s.items === prev.items || s.ownerId !== user.id) return;
      clearTimeout(wishTimer);
      wishTimer = setTimeout(
        () => mutations.replaceWishlist(useWishlist.getState().items.map((i) => i.productId)).catch(() => undefined),
        600,
      );
    });
    return () => {
      unCart();
      unWish();
      clearTimeout(cartTimer);
      clearTimeout(wishTimer);
    };
  }, [user]);

  return null;
}
