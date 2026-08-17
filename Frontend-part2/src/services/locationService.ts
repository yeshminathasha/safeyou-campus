/**
 * Location service — thin wrapper around expo-location for permission
 * requests and reading device position. Not a Supabase-table service; this
 * talks to on-device sensors only. Pair with journeyService.addLocationPing
 * to persist a reading (this file's DeviceLocation shape lines up with that
 * function's lat/lng/timestamp arguments).
 *
 * REQUIRES expo-location, which is not currently installed in this project
 * (checked package.json and node_modules — absent from both). Run:
 *   npx expo install expo-location
 * before this file will type-check or run.
 */

import * as Location from 'expo-location';

import type { ServiceError } from '@/services/authService';

/** A single device location reading, in the shape journeyService.addLocationPing expects. */
export interface DeviceLocation {
  lat: number;
  lng: number;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: string;
}

function mapLocationObjectToDeviceLocation(
  locationObject: Location.LocationObject
): DeviceLocation {
  return {
    lat: locationObject.coords.latitude,
    lng: locationObject.coords.longitude,
    accuracy: locationObject.coords.accuracy,
    heading: locationObject.coords.heading,
    speed: locationObject.coords.speed,
    timestamp: new Date(locationObject.timestamp).toISOString(),
  };
}

function toErrorMessage(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback;
}

/** Requests foreground location permission and reports whether it was granted. */
export async function requestForegroundPermissions(): Promise<{
  data: boolean | null;
  error: ServiceError | null;
}> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return { data: status === Location.PermissionStatus.GRANTED, error: null };
  } catch (caught) {
    return {
      data: null,
      error: { message: toErrorMessage(caught, 'Failed to request location permissions.') },
    };
  }
}

/** Reads the device's current position once. Caller must request permission first. */
export async function getCurrentPosition(
  options: Location.LocationOptions = { accuracy: Location.Accuracy.Balanced }
): Promise<{ data: DeviceLocation | null; error: ServiceError | null }> {
  try {
    const locationObject = await Location.getCurrentPositionAsync(options);
    return { data: mapLocationObjectToDeviceLocation(locationObject), error: null };
  } catch (caught) {
    return {
      data: null,
      error: { message: toErrorMessage(caught, 'Failed to get current position.') },
    };
  }
}

/**
 * Subscribes to position updates; returns an unsubscribe function.
 * Safe to unsubscribe before the underlying watch has finished starting up.
 */
export function watchPosition(
  onUpdate: (location: DeviceLocation) => void,
  options: Location.LocationOptions = { accuracy: Location.Accuracy.Balanced }
): () => void {
  let subscription: Location.LocationSubscription | null = null;
  let cancelled = false;

  Location.watchPositionAsync(options, (locationObject) => {
    onUpdate(mapLocationObjectToDeviceLocation(locationObject));
  })
    .then((sub) => {
      if (cancelled) {
        sub.remove();
      } else {
        subscription = sub;
      }
    })
    .catch(() => {
      // Intentionally swallowed here: watchPositionAsync rejecting (e.g.
      // permission revoked mid-flight) has no synchronous caller to report
      // it to, since this function already returned. Callers who need to
      // know about failures should call requestForegroundPermissions first
      // and check its result before calling watchPosition.
    });

  return () => {
    cancelled = true;
    subscription?.remove();
  };
}
