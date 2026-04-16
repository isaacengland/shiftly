import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { useDashStore } from '../store/dashStore';

type PermissionStatus = 'undetermined' | 'granted' | 'denied';

/**
 * Haversine formula — returns distance in miles between two lat/lng points.
 */
function haversineDistanceMiles(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 3958.8; // Earth radius in miles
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
 * Tracks GPS mileage while a dash is active.
 *
 * - Requests foreground location permission on mount.
 * - Starts/stops the watcher based on `isActive` from dashStore.
 * - Filters out noisy GPS jitter (< 10m accuracy or < 0.005 mi delta).
 * - Accumulates total miles into dashStore via setMiles.
 */
export function useLocationTracking() {
  const { isActive, setMiles, miles } = useDashStore();
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('undetermined');
  const watcherRef = useRef<Location.LocationSubscription | null>(null);
  const lastPositionRef = useRef<{ lat: number; lon: number } | null>(null);
  const accumulatedMilesRef = useRef<number>(0);

  // Request permission once on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status === 'granted' ? 'granted' : 'denied');
    })();
  }, []);

  // Start / stop watching based on isActive
  useEffect(() => {
    if (!isActive || permissionStatus !== 'granted') {
      // Stop any existing watcher when dash ends or permission missing
      if (watcherRef.current) {
        watcherRef.current.remove();
        watcherRef.current = null;
      }
      // Reset internal tracking state when dash ends
      if (!isActive) {
        lastPositionRef.current = null;
        accumulatedMilesRef.current = 0;
      }
      return;
    }

    let cancelled = false;

    (async () => {
      watcherRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10, // only emit if moved ≥ 10 metres
          timeInterval: 5000,   // and at most every 5 seconds
        },
        (location) => {
          if (cancelled) return;

          const { latitude, longitude, accuracy } = location.coords;

          // Skip readings with poor accuracy (> 20m)
          if (accuracy !== null && accuracy > 20) return;

          const prev = lastPositionRef.current;
          if (prev) {
            const delta = haversineDistanceMiles(prev.lat, prev.lon, latitude, longitude);

            // Filter micro-jitter (< ~8m = 0.005 mi) that slips through distanceInterval
            if (delta >= 0.005) {
              accumulatedMilesRef.current += delta;
              setMiles(parseFloat(accumulatedMilesRef.current.toFixed(2)));
            }
          }

          lastPositionRef.current = { lat: latitude, lon: longitude };
        },
      );
    })();

    return () => {
      cancelled = true;
      if (watcherRef.current) {
        watcherRef.current.remove();
        watcherRef.current = null;
      }
    };
  }, [isActive, permissionStatus]);

  return { permissionStatus };
}
