import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { SessionLog, Vehicle } from '../types/session';

interface SessionState {
  sessions: SessionLog[];
  vehicles: Vehicle[];
  // Tracks whether the initial Supabase fetch has completed. Prevents redundant
  // network calls when multiple screens mount and call load() concurrently.
  loaded: boolean;
  load: () => Promise<void>;
  addSession: (session: SessionLog) => Promise<void>;
  updateSession: (id: string, updates: Partial<SessionLog>) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  addVehicle: (vehicle: Vehicle) => Promise<void>;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
}

// Translates the app's camelCase SessionLog shape into the snake_case column
// names expected by the Supabase 'sessions' table.
function toRow(s: SessionLog) {
  return {
    id: s.id,
    date: s.date,
    start_time: s.startTime,
    end_time: s.endTime,
    miles: s.miles,
    base_pay: s.basePay,
    tips: s.tips,
    extra_pay: s.extraPay,
    offers: s.offers,
    deliveries: s.deliveries,
    gas_price: s.gasPrice,
    vehicle_id: s.vehicleId || null,
  };
}

// Translates a raw Supabase row back into the app's SessionLog type.
// vehicleId defaults to '' rather than null so downstream code can safely
// compare it with string vehicle IDs without null checks.
function fromRow(row: any): SessionLog {
  return {
    id: row.id,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    miles: row.miles,
    basePay: row.base_pay,
    tips: row.tips,
    extraPay: row.extra_pay,
    offers: row.offers,
    deliveries: row.deliveries,
    gasPrice: row.gas_price,
    vehicleId: row.vehicle_id ?? '',
  };
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],
  vehicles: [],
  loaded: false,

  load: async () => {
    // Guard against duplicate fetches — multiple screens mount and call load().
    if (get().loaded) return;
    // Fetch sessions and vehicles in parallel to minimize load time.
    const [{ data: sessData }, { data: vehData }] = await Promise.all([
      supabase.from('sessions').select('*').order('start_time', { ascending: false }),
      supabase.from('vehicles').select('*').order('name'),
    ]);
    set({
      sessions: (sessData ?? []).map(fromRow),
      vehicles: (vehData ?? []) as Vehicle[],
      loaded: true,
    });
  },

  // Optimistically prepends the new session returned by Supabase (which
  // includes server-assigned fields) rather than the locally constructed one.
  addSession: async (session) => {
    const { data, error } = await supabase
      .from('sessions').insert(toRow(session)).select().single();
    if (!error && data) set((s) => ({ sessions: [fromRow(data), ...s.sessions] }));
  },

  updateSession: async (id, updates) => {
    const current = get().sessions.find((s) => s.id === id);
    if (!current) return;
    // Merge updates onto the full current record before sending to Supabase,
    // since the API requires all columns to be present on update.
    const { data, error } = await supabase
      .from('sessions').update(toRow({ ...current, ...updates })).eq('id', id).select().single();
    if (!error && data) {
      set((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? fromRow(data) : x)) }));
    }
  },

  deleteSession: async (id) => {
    const { error } = await supabase.from('sessions').delete().eq('id', id);
    if (!error) set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) }));
  },

  addVehicle: async (vehicle) => {
    const { data, error } = await supabase
      .from('vehicles').insert(vehicle).select().single();
    if (!error && data) set((s) => ({ vehicles: [...s.vehicles, data as Vehicle] }));
  },

  updateVehicle: async (id, updates) => {
    const { data, error } = await supabase
      .from('vehicles').update(updates).eq('id', id).select().single();
    if (!error && data) {
      set((s) => ({ vehicles: s.vehicles.map((v) => (v.id === id ? (data as Vehicle) : v)) }));
    }
  },

  deleteVehicle: async (id) => {
    const { error } = await supabase.from('vehicles').delete().eq('id', id);
    if (!error) set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id) }));
  },
}));