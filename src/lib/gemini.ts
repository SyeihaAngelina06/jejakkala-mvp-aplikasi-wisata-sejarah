/**
 * AI Agent NPC dengan Gemini API (REST generateContent lewat fetch biasa).
 */
import type { Quest } from './types';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.8-flash';
/**
 * Model cadangan, dipisah koma. Dicoba hanya jika model utama sibuk (503),
 * kena batas kuota (429), atau timeout. Default gemini-3.6-flash: gemini-3.7-flash
 * sudah deprecated dan otomatis dialihkan ke gemini-3.8-flash, jadi tidak berguna sebagai cadangan.
 */
const FALLBACK_MODELS = (process.env.EXPO_PUBLIC_GEMINI_FALLBACK_MODEL || 'gemini-3.6-flash')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
/** Urutan percobaan: tiap model paling banyak sekali per balasan */
const MODELS = [...new Set([MODEL, ...FALLBACK_MODELS])];

const endpoint = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

export const isGeminiConfigured = Boolean(API_KEY);

/** Batas tunggu per percobaan (per model) */
export const GEMINI_TIMEOUT_MS = 6000;

/** Galat Gemini beserta kode HTTP, agar bisa diputuskan perlu mencoba model cadangan atau tidak */
export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly kind: 'http' | 'timeout' | 'network' | 'empty' | 'aborted',
  ) {
    super(message);
  }
}

/** 503 (model sibuk), 429 (kuota/batas laju), dan timeout layak dicoba di model lain */
function shouldTryFallback(e: GeminiError): boolean {
  return e.kind === 'timeout' || e.status === 503 || e.status === 429;
}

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

/**
 * Minta balasan NPC. Model utama dicoba sekali; jika gagal karena 503, 429, atau timeout,
 * model cadangan dicoba sekali. Jika semua gagal, galat dilempar dan pemanggil memakai cerita tersimpan.
 */
export async function askNpc(
  quest: Quest,
  playerName: string,
  history: ChatTurn[],
  signal?: AbortSignal,
): Promise<string> {
  if (!API_KEY) throw new GeminiError('Kunci Gemini belum diisi', null, 'http');

  const systemPrompt = buildSystemPrompt(quest, playerName);
  const contents = history.map((t) => ({ role: t.role, parts: [{ text: t.prompt ?? t.text }] }));

  let lastError: GeminiError | null = null;
  for (let i = 0; i < MODELS.length; i++) {
    try {
      return await callModel(MODELS[i], API_KEY, systemPrompt, contents, signal);
    } catch (e) {
      lastError = e as GeminiError;
      if (lastError.kind === 'aborted' || !shouldTryFallback(lastError)) break;
      if (i < MODELS.length - 1) console.log(`[JejakKala] Gemini: mencoba model cadangan ${MODELS[i + 1]}`);
    }
  }
  throw lastError ?? new GeminiError('Gemini tidak memberi jawaban', null, 'empty');
}

/** Satu percobaan ke satu model, dengan batas waktu GEMINI_TIMEOUT_MS dan log durasi */
async function callModel(
  model: string,
  apiKey: string,
  systemPrompt: string,
  contents: { role: string; parts: { text: string }[] }[],
  signal?: AbortSignal,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const onOuterAbort = () => controller.abort();
  signal?.addEventListener('abort', onOuterAbort);
  const startedAt = Date.now();
  let error: GeminiError | null = null;

  try {
    let res: Response;
    try {
      res = await fetch(endpoint(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.9, maxOutputTokens: 512, thinkingConfig: thinkingConfig(model) },
        }),
      });
    } catch (e) {
      if (signal?.aborted) throw new GeminiError('Dibatalkan', null, 'aborted');
      if (controller.signal.aborted) {
        throw new GeminiError(`Gemini tidak menjawab dalam ${GEMINI_TIMEOUT_MS / 1000} detik`, null, 'timeout');
      }
      throw new GeminiError((e as Error).message, null, 'network');
    }

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new GeminiError(json?.error?.message ?? `Gemini error ${res.status}`, res.status, 'http');
    }
    const text: string | undefined = json?.candidates?.[0]?.content?.parts
      ?.filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim();
    if (!text) throw new GeminiError('Gemini tidak memberi jawaban', res.status, 'empty');
    return text;
  } catch (e) {
    // Timeout bisa juga terjadi saat membaca isi respons
    error =
      e instanceof GeminiError
        ? e
        : controller.signal.aborted && !signal?.aborted
          ? new GeminiError(`Gemini tidak menjawab dalam ${GEMINI_TIMEOUT_MS / 1000} detik`, null, 'timeout')
          : new GeminiError((e as Error).message, null, 'network');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    if (!error) {
      console.log(`[JejakKala] Gemini ${model}: ok dalam ${seconds} s`);
    } else {
      console.log(
        `[JejakKala] Gemini ${model}: ${error.kind === 'timeout' ? 'timeout' : 'gagal'} dalam ${seconds} s, HTTP ${error.status ?? '-'}, pesan: ${error.message}`,
      );
    }
  }
}
