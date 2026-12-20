/** Bentuk data di Firebase Realtime Database (lihat firebase/database-seed.json) */

export type LatLng = { lat: number; lng: number };

export type Chapter = {
  id: string;
  order: number;
  title: string;
  area: string;
  tagline: string;
  status: 'active' | 'soon';
  questCount: number;
  center?: LatLng;
  zoom?: number;
};

export type Badge = { id: string; name: string; description: string };

export type Quest = {
  id: string;
  order: number;
  name: string;
  lat: number;
  lng: number;
  points: number;
  npc: { name: string; role: string; persona: string };
  facts: string[];
  intro: string;
  riddle: { question: string; keywords: string[]; hint: string; answer: string };
  badge: Badge;
};

export type EarnedBadge = Badge & { questId: string; chapterId: string; earnedAt: number };

export type UserProfile = {
  displayName: string;
  email: string;
  createdAt: number;
  points: number;
  badges?: Record<string, EarnedBadge>;
  progress?: Record<string, Record<string, { completedAt: number }>>;
};

export type JurnalEntry = {
  id: string;
  title: string;
  note: string;
  coordinates: string;
  accuration: string;
  createdAt: number;
  updatedAt?: number;
};

/**
 * Firebase menyimpan array sebagai objek {"0": .., "1": ..}.
 * Fungsi ini mengubahnya kembali menjadi array biasa.
 */
export function toArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value.filter((v) => v != null) as T[];
  if (value && typeof value === 'object') return Object.values(value) as T[];
  return [];
}

export function parseQuest(id: string, raw: any): Quest {
  return {
    ...raw,
    id,
    facts: toArray<string>(raw.facts),
    riddle: { ...raw.riddle, keywords: toArray<string>(raw.riddle?.keywords) },
  };
}
