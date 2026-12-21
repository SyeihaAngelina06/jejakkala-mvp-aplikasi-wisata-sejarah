/**
 * Memantau posisi GPS perangkat (expo-location, dikembangkan dari Acara 10).
 *
 * Urutan: posisi terakhir (cepat) -> jika kosong, posisi saat ini dengan batas 8 detik
 * -> pantau perubahan. Status tidak pernah menggantung di 'loading': jika semua gagal,
 * `message` berisi penjelasan dan `retry` mengulang dari awal.
 */
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import { withTimeout } from '@/lib/location';
import type { LatLng } from '@/lib/types';

export type LocationState = {
  position: (LatLng & { accuracy: number | null }) | null;
  status: 'loading' | 'ready' | 'denied' | 'off' | 'error';
  message: string | null;
};

export type UseLocationResult = LocationState & { retry: () => void };

function toPosition(loc: Location.LocationObject): NonNullable<LocationState['position']> {
  return { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy };
}

export function useLocation(enabled = true): UseLocationResult {
  const [state, setState] = useState<LocationState>({ position: null, status: 'loading', message: null });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setState({ position: null, status: 'loading', message: null });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;
    const update = (next: LocationState) => {
      if (!cancelled) setState(next);
    };

    (async () => {
      try {
        // 1. Cek layanan lokasi aktif
        const servicesOn = await Location.hasServicesEnabledAsync();
        if (!servicesOn) {
          update({ position: null, status: 'off', message: 'GPS mati. Aktifkan layanan lokasi di pengaturan HP, lalu coba lagi.' });
          return;
        }
        // 2. Minta izin lokasi foreground
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          update({ position: null, status: 'denied', message: 'Izin lokasi ditolak. Izinkan lokasi di pengaturan HP, atau aktifkan Mode Demo.' });
          return;
        }

        // 3. Posisi terakhir dulu agar cepat tampil
        const last = await Location.getLastKnownPositionAsync({});
        if (last) {
          update({ position: toPosition(last), status: 'ready', message: null });
        } else {
          // 4. Tidak ada posisi tersimpan: minta posisi saat ini, maksimal 8 detik
          try {
            const current = await withTimeout(
              Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            );
            update({ position: toPosition(current), status: 'ready', message: null });
          } catch {
            update({
              position: null,
              status: 'error',
              message: 'Posisimu belum terdeteksi. Pindah ke tempat terbuka atau dekat jendela, lalu coba lagi.',
            });
          }
        }

        // 5. Pantau perubahan. Jika langkah 4 gagal, fix berikutnya tetap menghapus pesan galat.
        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, distanceInterval: 5, timeInterval: 4000 },
          (loc) => update({ position: toPosition(loc), status: 'ready', message: null }),
        );
        if (cancelled) subscription.remove();
      } catch (e) {
        update({ position: null, status: 'error', message: `Gagal membaca lokasi: ${(e as Error).message}` });
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled, attempt]);

  return { ...state, retry };
}
