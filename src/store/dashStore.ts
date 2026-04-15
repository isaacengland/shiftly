import { create } from 'zustand';

interface DashState {
  isActive: boolean;
  startTime: Date | null;
  endTime: Date | null;
  miles: number;
  startDash: () => void;
  endDash: () => void;
  setMiles: (miles: number) => void;
  reset: () => void;
}

export const useDashStore = create<DashState>((set) => ({
  isActive: false,
  startTime: null,
  endTime: null,
  miles: 0,

  startDash: () => set({ isActive: true, startTime: new Date(), endTime: null, miles: 0 }),
  endDash: () => set((state) => ({ isActive: false, endTime: new Date() })),
  setMiles: (miles) => set({ miles }),
  reset: () => set({ isActive: false, startTime: null, endTime: null, miles: 0 }),
}));
