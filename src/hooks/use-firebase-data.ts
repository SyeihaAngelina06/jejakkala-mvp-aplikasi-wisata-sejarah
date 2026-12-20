/**
 * Hook pembaca data Realtime Database dengan onValue (realtime, seperti Acara 10).
 */
import { onValue, ref } from 'firebase/database';
import { useEffect, useState } from 'react';

import { getDb } from '@/lib/firebase';
import { parseQuest, type Chapter, type JurnalEntry, type Quest, type UserProfile } from '@/lib/types';

type State<T> = { data: T; loading: boolean; error: string | null };

function useValue<T>(path: string | null, transform: (raw: any) => T, initial: T): State<T> {
  const [state, setState] = useState<State<T>>({ data: initial, loading: !!path, error: null });

  useEffect(() => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true }));
    const unsubscribe = onValue(
      ref(getDb(), path),
      (snapshot) => setState({ data: transform(snapshot.val()), loading: false, error: null }),
      (err) => setState({ data: initial, loading: false, error: err.message }),
    );
    return () => unsubscribe();
    // transform & initial sengaja tidak dimasukkan: keduanya didefinisikan statis
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  return state;
}

const EMPTY: never[] = [];

export function useChapters() {
  return useValue<Chapter[]>(
    'chapters',
    (raw) =>
      raw
        ? Object.entries(raw as Record<string, Omit<Chapter, 'id'>>)
            .map(([id, c]) => ({ ...c, id }))
            .sort((a, b) => a.order - b.order)
        : [],
    EMPTY,
  );
}

export function useQuests(chapterId: string) {
  return useValue<Quest[]>(
    `quests/${chapterId}`,
    (raw) =>
      raw
        ? Object.entries(raw as Record<string, unknown>)
            .map(([id, q]) => parseQuest(id, q))
            .sort((a, b) => a.order - b.order)
        : [],
    EMPTY,
  );
}

export function useQuest(chapterId: string, questId: string | undefined) {
  return useValue<Quest | null>(
    questId ? `quests/${chapterId}/${questId}` : null,
    (raw) => (raw && questId ? parseQuest(questId, raw) : null),
    null,
  );
}

export function useUserProfile(uid: string | undefined) {
  return useValue<UserProfile | null>(uid ? `users/${uid}` : null, (raw) => raw ?? null, null);
}

export function useJurnal(uid: string | undefined) {
  return useValue<JurnalEntry[]>(
    uid ? `jurnal/${uid}` : null,
    (raw) =>
      raw
        ? Object.entries(raw as Record<string, Omit<JurnalEntry, 'id'>>)
            .map(([id, j]) => ({ ...j, id }))
            .sort((a, b) => b.createdAt - a.createdAt)
        : [],
    EMPTY,
  );
}

/** Jumlah misi selesai di satu chapter */
export function completedCount(profile: UserProfile | null, chapterId: string): number {
  return Object.keys(profile?.progress?.[chapterId] ?? {}).length;
}
