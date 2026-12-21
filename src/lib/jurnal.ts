/**
 * CRUD Buku Jejak di Realtime Database (pola Acara 10, 11, 12).
 * Path tetap jurnal/{uid}. Membuat jejak tidak memberi poin.
 */
import { push, ref, remove, serverTimestamp, update } from 'firebase/database';

import { getDb } from './firebase';

export type JurnalInput = { title: string; note: string; coordinates: string; accuration: string };

/** Create: push data baru ke jurnal/{uid} */
export function createJurnal(uid: string, data: JurnalInput) {
  return push(ref(getDb(), `jurnal/${uid}`), { ...data, createdAt: serverTimestamp() });
}

/** Update: ubah sebagian field berdasarkan id */
export function updateJurnal(uid: string, id: string, data: JurnalInput) {
  return update(ref(getDb(), `jurnal/${uid}/${id}`), { ...data, updatedAt: serverTimestamp() });
}

/** Delete: hapus berdasarkan id */
export function deleteJurnal(uid: string, id: string) {
  return remove(ref(getDb(), `jurnal/${uid}/${id}`));
}

/** "lat,lng" -> {lat, lng}; null jika format salah */
export function parseCoordinates(text: string): { lat: number; lng: number } | null {
  const parts = text.split(',').map((p) => parseFloat(p.trim()));
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) return null;
  const [lat, lng] = parts;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}
