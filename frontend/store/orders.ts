'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Access keys for orders placed on this device, so a guest can reopen
 * their order page (and come back from the payment gateway) without the key in the URL.
 */
interface OrdersState {
  keys: Record<string, string>;
  remember: (id: string, key: string) => void;
}

export const useOrderKeys = create<OrdersState>()(
  persist(
    (set) => ({
      keys: {},
      remember: (id, key) =>
        set((s) => {
          const entries = Object.entries({ ...s.keys, [id]: key });
          return { keys: Object.fromEntries(entries.slice(-20)) }; // keep the last 20
        }),
    }),
    { name: 'resham-orders', storage: createJSONStorage(() => localStorage) },
  ),
);
