/**
 * Utilitas lokasi bersama (dipakai hook GPS dan form Buku Jejak).
 */
import * as Location from 'expo-location';

/** Batas tunggu GPS sebelum dianggap gagal */
export const LOCATION_TIMEOUT_MS = 8000;

/** Batalkan penantian jika `promise` tidak selesai dalam `ms` milidetik */
export function withTimeout<T>(promise: Promise<T>, ms = LOCATION_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export type OneShotResult =
  | { ok: true; lat: number; lng: number; accuracy: number | null; stale: boolean }
  | { ok: false; message: string };

/**
 * Ambil posisi sekali: cek layanan & izin, minta posisi saat ini (maksimal 8 detik),
 * lalu pakai posisi terakhir yang tersimpan jika gagal atau terlalu lama.
 */
export async function getPositionOnce(timeoutMs = LOCATION_TIMEOUT_MS): Promise<OneShotResult> {
  try {
    if (!(await Location.hasServicesEnabledAsync())) {
      return { ok: false, message: 'GPS mati. Aktifkan layanan lokasi lalu coba lagi.' };
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return { ok: false, message: 'Izin lokasi ditolak. Isi koordinat secara manual.' };
    }
    let loc: Location.LocationObject | null = null;
    let stale = false;
    try {
      loc = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), timeoutMs);
    } catch {
      loc = await Location.getLastKnownPositionAsync({});
      stale = true;
    }
    if (!loc) {
      return { ok: false, message: 'Lokasi belum didapat. Pindah ke tempat terbuka lalu coba lagi.' };
    }
    return { ok: true, lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy, stale };
  } catch (e) {
    return { ok: false, message: `Gagal membaca lokasi: ${(e as Error).message}` };
  }
}
