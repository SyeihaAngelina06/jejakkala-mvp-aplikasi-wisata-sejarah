/**
 * Utilitas lokasi bersama (dipakai hook GPS dan form Jurnal).
 */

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
