// Pemilihan dan pemeriksaan kualitas soal untuk anak SD kelas 2.
// Dipakai oleh halaman Kuis (agar soal tidak berulang) dan Generator AI (agar soal baru bermutu).

export type PoolQuestion = {
  id: string;
  skill_id?: string | null;
  prompt?: string | null;
  options_json?: unknown;
  answer?: string | null;
  [key: string]: unknown;
};

/** Teks disederhanakan agar soal yang "mirip persis" bisa dikenali sebagai kembar. */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseOptions(raw: unknown): string[] {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim());
}

/** Soal yang merujuk gambar, diagram, tabel, atau suara tidak bisa dijawab di aplikasi ini. */
export function needsVisualOrAudio(prompt: string): boolean {
  return /\[diagram\]|gambar|perhatikan|diagram|tabel|foto|dengarkan|listen to|look at the (picture|image)/i.test(prompt);
}

/** Soal layak dipakai: kalimat singkat, 3-4 pilihan berbeda, kunci jawaban ada di pilihan. */
export function isGoodQuestion(q: PoolQuestion): boolean {
  const prompt = (q.prompt ?? "").trim();
  if (prompt.length < 8 || prompt.length > 260) return false;
  if (/```|\*\*|^berikut|^tentu|json/i.test(prompt)) return false;
  const hasMedia = (q.visual !== undefined && q.visual !== null && q.visual !== "") || (typeof q.audio === "string" && q.audio.trim().length > 0);
  if (!hasMedia && needsVisualOrAudio(prompt)) return false;

  const options = parseOptions(q.options_json);
  if (options.length < 3 || options.length > 4) return false;
  if (options.some((o) => o.length === 0 || o.length > 70)) return false;
  if (new Set(options.map((o) => normalizeText(o) || o)).size !== options.length) return false;

  const answer = (q.answer ?? "").trim();
  if (!answer) return false;
  return options.includes(answer);
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Kunci pembeda soal: kalimat + gambar + suara (soal bergambar boleh punya kalimat sama). */
export function questionKey(q: { prompt?: unknown; visual?: unknown; audio?: unknown }): string {
  return (
    normalizeText(String(q.prompt ?? "")) + "|" +
    (q.visual ? JSON.stringify(q.visual) : "") + "|" +
    normalizeText(String(q.audio ?? ""))
  );
}

/** Buang soal kembar (kalimat sama setelah dirapikan), simpan yang pertama. */
export function dedupeByPrompt<T extends PoolQuestion>(list: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const q of list) {
    const key = questionKey(q);
    if (!normalizeText(q.prompt ?? "") || seen.has(key)) continue;
    seen.add(key);
    result.push(q);
  }
  return result;
}

/**
 * Pilih soal yang BELUM pernah muncul, disebar merata antar-indikator (skill_id).
 * Kalau soal baru tidak cukup, daftar "sudah muncul" dikosongkan dan putaran baru dimulai.
 */
export function pickFresh<T extends PoolQuestion>(
  pool: T[],
  count: number,
  seenIds: string[],
): { picked: T[]; seen: string[] } {
  let seen = seenIds;
  let fresh = pool.filter((q) => !seen.includes(q.id));
  if (fresh.length < count) {
    seen = [];
    fresh = pool;
  }

  const groups = new Map<string, T[]>();
  for (const q of shuffle(fresh)) {
    const key = String(q.skill_id ?? "-");
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  const queues = shuffle([...groups.values()]);

  const picked: T[] = [];
  while (picked.length < count && queues.some((g) => g.length > 0)) {
    for (const group of queues) {
      const next = group.shift();
      if (next) picked.push(next);
      if (picked.length >= count) break;
    }
  }
  return { picked: shuffle(picked), seen: [...seen, ...picked.map((q) => q.id)].slice(-3000) };
}

/** Soal tambah/kurang yang angkanya melebihi 20 (buku Matematika Kelas II Bab 2 hanya sampai 20). */
export function isBeyondBook(q: PoolQuestion): boolean {
  if (!/^MTH-0[4-7]$/.test(String(q.skill_id ?? ""))) return false;
  const nums = (String(q.prompt ?? "") + " " + String(q.answer ?? "")).match(/\d+/g) ?? [];
  return nums.some((n) => Number(n) > 20);
}
