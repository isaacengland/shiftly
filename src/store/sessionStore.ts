import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SessionLog, Vehicle } from '../types/session';

const SESSIONS_KEY = 'shiftly_sessions';
const VEHICLES_KEY = 'shiftly_vehicles';

interface SessionState {
  sessions: SessionLog[];
  vehicles: Vehicle[];
  loaded: boolean;
  load: () => Promise<void>;
  addSession: (session: SessionLog) => Promise<void>;
  updateSession: (id: string, updates: Partial<SessionLog>) => Promise<void>;
  addVehicle: (vehicle: Vehicle) => Promise<void>;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],
  vehicles: [],
  loaded: false,

  load: async () => {
    if (get().loaded) return;
    try {
      const [sessRaw, vehRaw] = await Promise.all([
        AsyncStorage.getItem(SESSIONS_KEY),
        AsyncStorage.getItem(VEHICLES_KEY),
      ]);
      set({
        sessions: sessRaw ? JSON.parse(sessRaw) : [],
        vehicles: vehRaw ? JSON.parse(vehRaw) : [],
        loaded: true,
      });
    } catch {
      set({ loaded: true });
    }
  },

  addSession: async (session) => {
    const sessions = [session, ...get().sessions];
    set({ sessions });
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  },

  updateSession: async (id, updates) => {
    const sessions = get().sessions.map((s) => (s.id === id ? { ...s, ...updates } : s));
    set({ sessions });
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  },

  addVehicle: async (vehicle) => {
    const vehicles = [...get().vehicles, vehicle];
    set({ vehicles });
    await AsyncStorage.setItem(VEHICLES_KEY, JSON.stringify(vehicles));
  },

  updateVehicle: async (id, updates) => {
    const vehicles = get().vehicles.map((v) => (v.id === id ? { ...v, ...updates } : v));
    set({ vehicles });
    await AsyncStorage.setItem(VEHICLES_KEY, JSON.stringify(vehicles));
  },

  deleteVehicle: async (id) => {
    const vehicles = get().vehicles.filter((v) => v.id !== id);
    set({ vehicles });
    await AsyncStorage.setItem(VEHICLES_KEY, JSON.stringify(vehicles));
  },
}));
