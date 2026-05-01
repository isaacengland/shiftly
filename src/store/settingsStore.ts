import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type DateFilter = 'all' | 'today' | 'week' | 'month' | 'custom';

export interface StatVisibility {
  grossEarnings: boolean;
  profit: boolean;
  fuelCost: boolean;
  totalDeliveries: boolean;
  avgHourlyGross: boolean;
  avgHourlyProfit: boolean;
  totalMiles: boolean;
  mileageDeduction: boolean;
  totalOffers: boolean;
  avgNetEarningsPerMile: boolean;
  avgEarningsPerDelivery: boolean;
  totalSessions: boolean;
}

// All stats visible by default so new users see the full picture immediately.
const DEFAULT_VISIBILITY: StatVisibility = {
  grossEarnings: true, profit: true, fuelCost: true, totalDeliveries: true,
  avgHourlyGross: true, avgHourlyProfit: true, totalMiles: true, mileageDeduction: true,
  totalOffers: true, avgNetEarningsPerMile: true, avgEarningsPerDelivery: true, totalSessions: true,
};

// Single AsyncStorage key for the entire settings blob. Keeping it as one
// entry avoids multiple reads/writes and makes migration easier in the future.
const SETTINGS_KEY = 'shiftly_settings';

interface SettingsState {
  hourlyGoal: string;
  gasPrice: string;
  dateFilter: DateFilter;
  customRange: { start: string; end: string };
  statVisibility: StatVisibility;
  // Prevents overwriting in-memory state with stale storage on subsequent mounts.
  loaded: boolean;
  load: () => Promise<void>;
  save: () => Promise<void>;
  setHourlyGoal: (goal: string) => void;
  setGasPrice: (price: string) => void;
  setDateFilter: (filter: DateFilter) => void;
  setCustomRange: (range: { start: string; end: string }) => void;
  toggleStatVisibility: (key: keyof StatVisibility) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  hourlyGoal: '10.00',
  gasPrice: '3.45',
  dateFilter: 'all',
  customRange: { start: '', end: '' },
  statVisibility: DEFAULT_VISIBILITY,
  loaded: false,

  load: async () => {
    if (get().loaded) return;
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          ...parsed,
          // Fall back to the store default if gasPrice was absent from the
          // stored blob (e.g. first run after adding the field).
          gasPrice: parsed.gasPrice ?? get().gasPrice,
          loaded: true,
        });
      } else {
        set({ loaded: true });
      }
    } catch { set({ loaded: true }); }
  },

  // Persists only the user-facing preferences, not transient UI state like
  // dateFilter or loaded, which should reset between app sessions.
  save: async () => {
    const { hourlyGoal, gasPrice, dateFilter, customRange, statVisibility } = get();
    try {
      await AsyncStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ hourlyGoal, gasPrice, dateFilter, customRange, statVisibility })
      );
      console.log('[settings] saved gasPrice:', gasPrice);
    } catch (e) {
      console.log('[settings] save error:', e);
    }
  },

  // Each setter updates state then immediately persists, so there's no
  // separate "save" step for the user — changes are durable on every tap.
  setHourlyGoal: (hourlyGoal) => { set({ hourlyGoal }); get().save(); },
  setGasPrice: (gasPrice) => { set({ gasPrice }); get().save(); },
  setDateFilter: (dateFilter) => { set({ dateFilter }); get().save(); },
  setCustomRange: (customRange) => { set({ customRange }); get().save(); },
  toggleStatVisibility: (key) => {
    const statVisibility = { ...get().statVisibility, [key]: !get().statVisibility[key] };
    set({ statVisibility });
    get().save();
  },
}));