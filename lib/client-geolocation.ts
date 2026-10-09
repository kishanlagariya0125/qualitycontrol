'use client';

export interface BestDevicePosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
}

export type PositionProgress = (position: BestDevicePosition) => void;

export class DeviceLocationError extends Error {
  readonly code: number;

  constructor(message: string, code = 0) {
    super(message);
    this.name = 'DeviceLocationError';
    this.code = code;
  }
}

function toPosition(position: GeolocationPosition): BestDevicePosition {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    altitude: position.coords.altitude,
    heading: position.coords.heading,
    speed: position.coords.speed,
  };
}

export function collectBestDevicePosition({
  maxWaitMs = 25000,
  targetAccuracyM = 50,
  onProgress,
}: {
  maxWaitMs?: number;
  targetAccuracyM?: number;
  onProgress?: PositionProgress;
} = {}): Promise<BestDevicePosition> {
  if (!navigator.geolocation) {
    return Promise.reject(new DeviceLocationError('Your browser does not support device location.', 2));
  }

  return new Promise((resolve, reject) => {
    let watchId: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let best: BestDevicePosition | null = null;
    let settled = false;

    const cleanup = () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (timer) clearTimeout(timer);
      watchId = null;
      timer = null;
    };

    const finish = (result?: BestDevicePosition, error?: DeviceLocationError) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (result) resolve(result);
      else reject(error || new DeviceLocationError('Your device could not provide a location.', 2));
    };

    const onSuccess = (position: GeolocationPosition) => {
      const next = toPosition(position);
      if (!Number.isFinite(next.accuracy) || next.accuracy < 0) return;
      if (!best || next.accuracy < best.accuracy) {
        best = next;
        onProgress?.(next);
      }
      if (next.accuracy <= targetAccuracyM) finish(next);
    };

    const onError = (error: GeolocationPositionError) => {
      if (best) return;
      finish(undefined, new DeviceLocationError(
        error.code === error.PERMISSION_DENIED
          ? 'Location permission was denied.'
          : error.code === error.TIMEOUT
            ? 'Location detection timed out.'
            : 'Your device could not provide a location.',
        error.code,
      ));
    };

    try {
      watchId = navigator.geolocation.watchPosition(onSuccess, onError, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: maxWaitMs,
      });
      timer = setTimeout(() => {
        if (best) finish(best);
        else finish(undefined, new DeviceLocationError('Location detection timed out.', 3));
      }, maxWaitMs);
    } catch {
      finish(undefined, new DeviceLocationError('Your device could not provide a location.', 2));
    }
  });
}

export function formatAccuracy(accuracy: number | null | undefined): string {
  if (accuracy == null || !Number.isFinite(accuracy)) return 'Accuracy unavailable';
  if (accuracy >= 1000) return `approximately ${(accuracy / 1000).toFixed(1)} km`;
  return `approximately ${Math.round(accuracy)} m`;
}

export function accuracyLabel(accuracy: number | null | undefined): 'excellent' | 'good' | 'moderate' | 'poor' | 'unknown' {
  if (accuracy == null || !Number.isFinite(accuracy)) return 'unknown';
  if (accuracy <= 25) return 'excellent';
  if (accuracy <= 75) return 'good';
  if (accuracy <= 250) return 'moderate';
  return 'poor';
}
