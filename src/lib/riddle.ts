/**
 * Validasi jawaban teka-teki dilakukan di aplikasi (bukan oleh AI),
 * supaya hasilnya pasti dan tidak bisa diakali lewat chat.
 */
export function normalizeAnswer(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Benar jika salah satu kata kunci muncul sebagai kata utuh di jawaban */
export function isCorrectAnswer(answer: string, keywords: string[]): boolean {
  const padded = ` ${normalizeAnswer(answer)} `;
  return keywords.some((k) => {
    const key = normalizeAnswer(k);
    return key.length > 0 && padded.includes(` ${key} `);
  });
}
