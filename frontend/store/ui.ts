'use client';

import { create } from 'zustand';

interface UiState {
  introDone: boolean;
  menuOpen: boolean;
  setIntroDone: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
}

export const useUi = create<UiState>((set) => ({
  introDone: false,
  menuOpen: false,
  setIntroDone: (introDone) => set({ introDone }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
}));
