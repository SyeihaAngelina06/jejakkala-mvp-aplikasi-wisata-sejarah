/**
 * Memantau posisi GPS perangkat (expo-location, dikembangkan dari Acara 10).
 */
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { LatLng } from '@/lib/types';

export type LocationState = {
  position: (LatLng & { accuracy: number | null }) | null;
  status: 'loading' | 'ready' | 'denied' | 'off' | 'error';
  message: string | null;
};

export function useLocation(enabled = true): LocationState {
  const [state, setState] = useState<LocationState>({ position: null, status: 'loading', message: null });

  useEffect(() => {
    if (!enabled) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      try {
        // 1. Cek layanan lokasi aktif
        const servicesOn = await Location.hasServicesEnabledAsync();
        if (!servicesOn) {
          setState({ position: null, status: 'off', message: 'GPS mati. Aktifkan layanan lokasi di pengaturan HP.' });
          return;
        }
        // 2. Minta izin lokasi foreground
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setState({ position: null, status: 'denied', message: 'Izin lokasi ditolak. Aktifkan Mode Demo atau izinkan lokasi di pengaturan.' });
          return;
        }
        // 3. Posisi terakhir dulu agar cepat tampil, lalu pantau perubahan
        const last = await Location.getLastKnownPositionAsync({});
        if (last && !cancelled) {
          setState({
            position: { lat: last.coords.latitude, lng: last.coords.longitude, accuracy: last.coords.accuracy },
            status: 'ready',
            message: null,
          });
        }
        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 4000 },
          (loc) => {
            setState({
              position: { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy },
              status: 'ready',
              message: null,
            });
          },
        );
        if (cancelled) subscription.remove();
      } catch (e) {
        setState({ position: null, status: 'error', message: (e as Error).message });
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled]);

  return state;
}
