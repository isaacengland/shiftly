/**
 * Background location task for Shiftly.
 *
 * IMPORTANT: This file must be imported at the app entry point (index.ts)
 * so that TaskManager.defineTask() runs before any location events arrive.
 * TaskManager tasks live in the same JS context as the app, which means
 * we can read/write the Zustand store directly from here.
 */

import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { useDashStore } from '../store/dashStore';

export const LOCATION_TASK_NAME = 'shiftly-location-task';

// Module-level tracking state.
// These survive across background wakeups because the JS context stays alive.
let _lastLat: number | null = null;
let _lastLon: number | null = null;
let _accumulatedMiles = 0;

/**
 * Haversine formula — great-circle distance in miles.
 */
function haversineDistanceMiles(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Call this when a dash starts so tracking begins fresh.
 */
export function resetLocationTask() {
  _lastLat = null;
  _lastLon = null;
  _accumulatedMiles = 0;
}

TaskManager.defineTask(LOCATION_TASK_NAME, ({ data, error }: TaskManager.TaskManagerTaskBody) => {
  if (error) {
    console.warn('[locationTask] error:', error.message);
    return;
  }
  if (!data) return;

  const { locations } = data as { locations: Location.LocationObject[] };

  for (const loc of locations) {
    const { latitude, longitude, accuracy } = loc.coords;

    // Skip low-accuracy readings (> 20m)
    if (accuracy !== null && accuracy > 20) continue;

    if (_lastLat !== null && _lastLon !== null) {
      const delta = haversineDistanceMiles(_lastLat, _lastLon, latitude, longitude);

      // Filter GPS jitter (< ~8m)
      if (delta >= 0.005) {
        _accumulatedMiles += delta;
        useDashStore.getState().setMiles(parseFloat(_accumulatedMiles.toFixed(2)));
      }
    }

    _lastLat = latitude;
    _lastLon = longitude;
  }
});
