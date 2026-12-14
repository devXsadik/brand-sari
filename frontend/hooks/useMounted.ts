'use client';
import { useEffect, useState } from 'react';

/** true after hydration — guards persisted-store values to avoid SSR mismatch. */
export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
