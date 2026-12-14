'use client';

import { create } from 'zustand';

interface StoryState {
  open: boolean;
  index: number;
  /** element focused before opening, restored on close */
  returnFocus: HTMLElement | null;
  openAt: (index: number) => void;
  setIndex: (index: number) => void;
  close: () => void;
}

export const useStory = create<StoryState>((set, get) => ({
  open: false,
  index: 0,
  returnFocus: null,
  openAt: (index) =>
    set({ open: true, index, returnFocus: (typeof document !== 'undefined' ? document.activeElement : null) as HTMLElement | null }),
  setIndex: (index) => set({ index }),
  close: () => {
    const el = get().returnFocus;
    set({ open: false, returnFocus: null });
    setTimeout(() => el?.focus?.(), 0);
  },
}));
