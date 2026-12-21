/**
 * AI Agent NPC dengan Gemini API (REST generateContent lewat fetch biasa).
 */
import type { Quest } from './types';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.8-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export const isGeminiConfigured = Boolean(API_KEY);

/** Batas tunggu jawaban Gemini; lewat dari ini NPC memakai teks cadangan */
export const GEMINI_TIMEOUT_MS = 10000;

/**
 * Kurangi waktu berpikir model. Seri Gemini 3 memakai thinkingLevel
 * (3.8 Flash tidak mendukung 'minimal', jadi 'low' adalah yang tercepat);
 * seri 2.5 memakai thinkingBudget. Keduanya tidak boleh dikirim bersamaan.
 */
function thinkingConfig(model: string) {
  if (model.startsWith('gemini-2.5')) return { thinkingBudget: model.includes('pro') ? 128 : 0 };
  return { thinkingLevel: 'low' };
}

/** text = yang tampil di layar; prompt = yang dikirim ke model (boleh berisi catatan sistem) */
export type ChatTurn = { role: 'user' | 'model'; text: string; prompt?: string; hidden?: boolean };

export function buildSystemPrompt(quest: Quest, playerName: string): string {
  const facts = quest.facts.map((f) => `- ${f}`).join('\n');
  return `Kamu adalah ${quest.npc.name}, ${quest.npc.role}. Kamu NPC dalam game petualangan sejarah "JejakKala" yang berlokasi di ${quest.name}, Kotagede, Yogyakarta.
Kepribadianmu: ${quest.npc.persona}
Nama pemain: ${playerName}.

Cara bicara:
- Selalu tetap dalam peran sebagai ${quest.npc.name}. Bahasa Indonesia santai, boleh diselipi sedikit bahasa Jawa beserta artinya.
- Gaya seru dan hidup seperti NPC di game RPG, tidak kaku, tidak seperti buku pelajaran.
- Singkat: maksimal 4 kalimat pendek per balasan. Untuk sapaan pembuka maksimal 6 kalimat.
- Teks biasa saja, tanpa markdown, tanpa daftar berpoin.

Fakta sejarah yang boleh kamu pakai (jangan mengarang tanggal, nama, atau angka di luar ini):
${facts}
Jika ditanya hal di luar fakta ini, katakan dengan gaya peranmu bahwa itu di luar ingatanmu, lalu arahkan kembali ke petualangan.

Misi:
- Teka-teki yang harus kamu ajukan: "${quest.riddle.question}"
- Jawaban benarnya adalah "${quest.riddle.answer}". JANGAN pernah menyebutkan jawaban ini sampai catatan sistem menyatakan pemain sudah benar.
- Petunjuk yang boleh kamu berikan jika pemain kesulitan: ${quest.riddle.hint}
- Kamu tidak menilai benar atau salah sendiri. Ikuti catatan dalam kurung siku [Sistem: ...] di pesan pemain.`;
}

export const OPENING_PROMPT = (playerName: string, place: string) =>
  `[Sistem: Pemain ${playerName} baru saja tiba di ${place}. Sapa dia sesuai peranmu, ceritakan sejarah tempat ini secara seru dan singkat, lalu ajukan teka-teki misi.]`;

export const WRONG_NOTE =
  '[Sistem: Pesan pemain di atas BUKAN jawaban yang benar. Jika ia sedang mencoba menjawab, katakan belum tepat dengan gaya peranmu dan beri petunjuk tanpa membocorkan jawaban. Jika ia bertanya hal lain, jawab singkat sesuai peran lalu ingatkan teka-tekinya.]';

export const CORRECT_NOTE =
  '[Sistem: Jawaban pemain BENAR. Rayakan dengan gaya peranmu, sebutkan jawabannya, tambahkan satu fakta menarik singkat, lalu ucapkan selamat jalan. Maksimal 3 kalimat.]';

export async function askNpc(
  quest: Quest,
  playerName: string,
  history: ChatTurn[],
  signal?: AbortSignal,
): Promise<string> {
  if (!API_KEY) throw new Error('Kunci Gemini belum diisi');

  // Batalkan permintaan jika lewat 10 detik (atau jika pemanggil membatalkan)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const onOuterAbort = () => controller.abort();
  signal?.addEventListener('abort', onOuterAbort);
  const startedAt = Date.now();
  let outcome = 'gagal';
  // Detail kegagalan untuk log: kode HTTP dan pesan error dari Gemini
  let httpStatus: number | null = null;
  let errorDetail: string | null = null;

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(quest, playerName) }] },
        contents: history.map((t) => ({ role: t.role, parts: [{ text: t.prompt ?? t.text }] })),
        generationConfig: { temperature: 0.9, maxOutputTokens: 512, thinkingConfig: thinkingConfig(MODEL) },
      }),
    });

    httpStatus = res.status;
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      errorDetail = json?.error?.message ?? null;
      throw new Error(json?.error?.message ?? `Gemini error ${res.status}`);
    }
    const text: string | undefined = json?.candidates?.[0]?.content?.parts
      ?.filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim();
    if (!text) throw new Error('Gemini tidak memberi jawaban');
    outcome = 'ok';
    return text;
  } catch (e) {
    if (controller.signal.aborted && !signal?.aborted) {
      outcome = 'timeout';
      throw new Error(`Gemini tidak menjawab dalam ${GEMINI_TIMEOUT_MS / 1000} detik`);
    }
    errorDetail ??= (e as Error).message;
    throw e;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    if (outcome === 'ok') {
      console.log(`[JejakKala] Gemini ${MODEL}: ok dalam ${seconds} s`);
    } else {
      console.log(
        `[JejakKala] Gemini ${MODEL}: ${outcome} dalam ${seconds} s, HTTP ${httpStatus ?? '-'}, pesan: ${errorDetail ?? '-'}`,
      );
    }
  }
}
