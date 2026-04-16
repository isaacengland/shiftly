import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { useDashStore } from '../store/dashStore';
import { LOCATION_TASK_NAME, resetLocationTask } from '../tasks/locationTask';

type PermissionStatus = 'undetermined' | 'granted' | 'denied';

/**
 * Manages background GPS mileage tracking for an active dash.
 *
 * Uses Location.startLocationUpdatesAsync so tracking continues even when
 * the user switches to DoorDash or another app. The actual distance
 * accumulation and store updates happen inside the TaskManager task
 * defined in src/tasks/locationTask.ts.
 *
 * Permission flow:
 *   1. Requests foreground permission first (required before background).
 *   2. Then requests background permission ("Always Allow").
 *   Both are needed for tracking to work while DoorDash is active.
 */
export function useLocationTracking() {
  const { isActive } = useDashStore();
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('undetermined');

  // Request foreground then background permission on mount
  useEffect(() => {
    (async () => {
      const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
      if (fgStatus !== 'granted') {
        setPermissionStatus('denied');
        return;
      }

      const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
      setPermissionStatus(bgStatus === 'granted' ? 'granted' : 'denied');
    })();
  }, []);

  // Start / stop the background task based on isActive
  useEffect(() => {
    if (!isActive || permissionStatus !== 'granted') {
      // Stop tracking if running
      Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME).then((running) => {
        if (running) Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      });
      return;
    }

    // Reset accumulated state and start the background task
    resetLocationTask();

    Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
      accuracy: Location.Accuracy.High,
      distanceInterval: 10,       // emit every ≥ 10 metres moved
      timeInterval: 5000,         // and no more than every 5 seconds
      pausesUpdatesAutomatically: false, // never let iOS auto-pause the tracker
      showsBackgroundLocationIndicator: true, // blue bar on iOS — lets user know it's running
      foregroundService: {        // Android: keeps the task alive as a foreground service
        notificationTitle: 'Shiftly is tracking your mileage',
        notificationBody: 'Tap to return to the app.',
        notificationColor: '#6366F1',
      },
    });

    return () => {
      Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME).then((running) => {
        if (running) Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      });
    };
  }, [isActive, permissionStatus]);

  return { permissionStatus };
}
