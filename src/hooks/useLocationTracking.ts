import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { useDashStore } from '../store/dashStore';
import { LOCATION_TASK_NAME, resetLocationTask } from '../tasks/locationTask';

export type FgPermission = 'undetermined' | 'granted' | 'denied';
export type BgPermission = 'undetermined' | 'granted' | 'denied';

/**
 * Manages GPS mileage tracking for an active dash.
 *
 * Foreground and background permissions are tracked separately:
 *   - fgPermission: drives the GPS badge (ready vs no location)
 *   - bgPermission: drives a softer background warning in the UI
 *
 * This means "Allow Once" (foreground granted, background denied) correctly
 * shows "GPS ready" while still warning that mileage won't track while
 * DoorDash is the active app.
 */
export function useLocationTracking() {
  const { isActive } = useDashStore();
  const [fgPermission, setFgPermission] = useState<FgPermission>('undetermined');
  const [bgPermission, setBgPermission] = useState<BgPermission>('undetermined');

  // Request permissions on mount — foreground first (required before background).
  useEffect(() => {
    (async () => {
      const { status: fg } = await Location.requestForegroundPermissionsAsync();
      setFgPermission(fg === 'granted' ? 'granted' : 'denied');
      if (fg !== 'granted') return;

      // Background permission is requested separately and may be denied independently.
      // On iOS this shows the "Change to Always Allow" prompt.
      const { status: bg } = await Location.requestBackgroundPermissionsAsync();
      setBgPermission(bg === 'granted' ? 'granted' : 'denied');
    })();
  }, []);

  // Start / stop the background location task based on isActive + permissions.
  useEffect(() => {
    let cancelled = false;

    async function manageTask() {
      // Always stop any running instance first and await it fully — this prevents
      // a race condition where startLocationUpdatesAsync throws "task already running"
      // if the previous stop hasn't completed yet.
      try {
        const running = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
        if (running) await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      } catch {
        // Task wasn't registered yet — safe to ignore.
      }

      if (cancelled || !isActive || fgPermission !== 'granted') return;

      resetLocationTask();

      try {
        await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10,
          timeInterval: 5000,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'Shiftly is tracking your mileage',
            notificationBody: 'Tap to return to the app.',
            notificationColor: '#6366F1',
          },
        });
      } catch (e) {
        console.warn('[useLocationTracking] Failed to start location updates:', e);
      }
    }

    manageTask();

    return () => {
      cancelled = true;
      // Stop the task when the component unmounts or deps change so we don't
      // leave a dangling background task.
      Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)
        .then((running) => {
          if (running) Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
        })
        .catch(() => {});
    };
  }, [isActive, fgPermission]);

  return { fgPermission, bgPermission };
}
