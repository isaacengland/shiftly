import { create } from 'zustand';
import { useSettingsStore } from './settingsStore';
import type { PendingSession } from '../types/session';

interface DashState {
  isActive: boolean;
  startTime: Date | null;
  endTime: Date | null;
  miles: number;
  // Holds the computed session summary between endDash() and the user
  // submitting the log form. Cleared by LogFormScreen on submit or cancel.
  pendingSession: PendingSession | null;
  startDash: () => void;
  endDash: () => void;
  setMiles: (miles: number) => void;
  clearPending: () => void;
}

export const useDashStore = create<DashState>((set, get) => ({
  isActive: false,
  startTime: null,
  endTime: null,
  miles: 0,
  pendingSession: null,

  startDash: () =>
    set({ isActive: true, startTime: new Date(), endTime: null, miles: 0, pendingSession: null }),

  endDash: () => {
    const { startTime, miles } = get();
    // Read gasPrice at end-dash time rather than start, so the pending session
    // reflects whatever the user had set when they stopped — not when they started.
    const gasPrice = useSettingsStore.getState().gasPrice;
    const now = Date.now();
    const pending: PendingSession = {
      date: new Date().toISOString().split('T')[0],
      startTime: startTime ? startTime.getTime() : now,
      endTime: now,
      miles,
      gasPrice: parseFloat(gasPrice) || 0,
    };
    set({ isActive: false, endTime: new Date(), pendingSession: pending });
  },

  setMiles: (miles) => set({ miles }),
  clearPending: () => set({ pendingSession: null }),
}));