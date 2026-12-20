/**
 * Mode Demo / Simulasi Lokasi: semua titik misi terbuka tanpa harus berada
 * di lokasi. Pilihan disimpan di AsyncStorage agar tetap aktif setelah reload.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import type { LatLng } from '@/lib/types';

const KEY = 'jejakkala:demo-mode';

/** Posisi simulasi: di depan Masjid Gedhe Mataram, Kotagede */
export const DEMO_POSITION: LatLng = { lat: -7.82905, lng: 110.39845 };

export function useDemoMode() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => setDemo(v === '1'));
  }, []);

  const toggle = useCallback(() => {
    setDemo((prev) => {
      const next = !prev;
      AsyncStorage.setItem(KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  return { demo, toggle };
}
