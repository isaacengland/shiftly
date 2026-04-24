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

const DEFAULT_VISIBILITY: StatVisibility = {
  grossEarnings: true, profit: true, fuelCost: true, totalDeliveries: true,
  avgHourlyGross: true, avgHourlyProfit: true, totalMiles: true, mileageDeduction: true,
  totalOffers: true, avgNetEarningsPerMile: true, avgEarningsPerDelivery: true, totalSessions: true,
};

const SETTINGS_KEY = 'shiftly_settings';

interface SettingsState {
  hourlyGoal: string;
  gasPrice: string;
  dateFilter: DateFilter;
  customRange: { start: string; end: string };
  statVisibility: StatVisibility;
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
          gasPrice: parsed.gasPrice ?? get().gasPrice, // keep store default if not in storage
          loaded: true,
        });
      } else {
        set({ loaded: true });
      }
    } catch { set({ loaded: true }); }
  },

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
