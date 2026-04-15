import { create } from 'zustand';
import type { PendingSession } from '../types/session';

interface DashState {
  isActive: boolean;
  startTime: Date | null;
  endTime: Date | null;
  miles: number;
  gasPrice: string;
  pendingSession: PendingSession | null;
  startDash: () => void;
  endDash: () => void;
  setMiles: (miles: number) => void;
  setGasPrice: (price: string) => void;
  clearPending: () => void;
}

export const useDashStore = create<DashState>((set, get) => ({
  isActive: false,
  startTime: null,
  endTime: null,
  miles: 0,
  gasPrice: '3.45',
  pendingSession: null,

  startDash: () =>
    set({ isActive: true, startTime: new Date(), endTime: null, miles: 0, pendingSession: null }),

  endDash: () => {
    const { startTime, miles, gasPrice } = get();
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
  setGasPrice: (price) => set({ gasPrice: price }),
  clearPending: () => set({ pendingSession: null }),
}));
