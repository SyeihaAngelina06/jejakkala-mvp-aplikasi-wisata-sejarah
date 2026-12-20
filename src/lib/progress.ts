/**
 * Menyimpan progres misi, poin, dan lencana ke Realtime Database.
 */
import { get, increment, ref, serverTimestamp, update } from 'firebase/database';

import { getDb } from './firebase';
import type { Quest } from './types';

export async function completeQuest(
  uid: string,
  chapterId: string,
  quest: Quest,
): Promise<{ alreadyDone: boolean }> {
  const db = getDb();
  const progressPath = `users/${uid}/progress/${chapterId}/${quest.id}`;

  // Cegah poin ganda jika misi sudah pernah diselesaikan
  const existing = await get(ref(db, progressPath));
  if (existing.exists()) return { alreadyDone: true };

  // Satu kali update multi-path: progres, lencana, dan poin tersimpan bersamaan
  await update(ref(db), {
    [progressPath]: { completedAt: serverTimestamp() },
    [`users/${uid}/badges/${quest.badge.id}`]: {
      ...quest.badge,
      questId: quest.id,
      chapterId,
      earnedAt: serverTimestamp(),
    },
    [`users/${uid}/points`]: increment(quest.points || 100),
  });
  return { alreadyDone: false };
}
