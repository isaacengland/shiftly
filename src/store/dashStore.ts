import { create } from 'zustand';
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
    const now = Date.now();
    const pending: PendingSession = {
      date: new Date().toISOString().split('T')[0],
      startTime: startTime ? startTime.getTime() : now,
      endTime: now,
      miles,
    };
    set({ isActive: false, endTime: new Date(), pendingSession: pending });
  },

  setMiles: (miles) => set({ miles }),
  clearPending: () => set({ pendingSession: null }),
}));