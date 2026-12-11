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

export type AdaptiveOptions = {
  skillWeights: Record<string, number>;
  dueIds: Set<string>;
  subjectAccuracy: number | null;
};

/**
 * Latihan pintar: sekitar 30% soal adalah soal yang pernah salah (waktunya diulang),
 * sisanya dipilih dengan bobot (materi lemah lebih sering) dan tingkat sulit menyesuaikan kemampuan.
 */
export function pickAdaptive<T extends PoolQuestion>(
  pool: T[],
  count: number,
  seenIds: string[],
  opts: AdaptiveOptions,
): { picked: T[]; seen: string[] } {
  const due = shuffle(pool.filter((q) => opts.dueIds.has(q.id))).slice(0, Math.max(1, Math.round(count * 0.3)));
  const dueSet = new Set(due.map((q) => q.id));

  let seen = seenIds;
  let left = pool.filter((q) => !dueSet.has(q.id) && !seen.includes(q.id));
  if (left.length < count - due.length) {
    seen = [];
    left = pool.filter((q) => !dueSet.has(q.id));
  }

  const acc = opts.subjectAccuracy;
  const difficultyFactor = (d: unknown): number => {
    if (acc === null) return 1;
    const level = String(d ?? "");
    if (acc >= 85) return level === "Mudah" ? 0.6 : level === "HOTS" ? 1.6 : 1;
    if (acc < 60) return level === "Mudah" ? 1.6 : level === "HOTS" ? 0.3 : 1;
    return 1;
  };

  const picked: T[] = [...due];
  const perSkill = new Map<string, number>();
  due.forEach((q) => perSkill.set(String(q.skill_id ?? "-"), (perSkill.get(String(q.skill_id ?? "-")) ?? 0) + 1));

  while (picked.length < count && left.length > 0) {
    const weights = left.map((q) => {
      const skill = String(q.skill_id ?? "-");
      const base = opts.skillWeights[skill] ?? 2;
      return Math.max(0.05, (base * difficultyFactor(q.difficulty)) / (1 + (perSkill.get(skill) ?? 0)));
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (idx < weights.length - 1 && r > weights[idx]) {
      r -= weights[idx];
      idx++;
    }
    const chosen = left[idx];
    picked.push(chosen);
    perSkill.set(String(chosen.skill_id ?? "-"), (perSkill.get(String(chosen.skill_id ?? "-")) ?? 0) + 1);
    left.splice(idx, 1);
  }
  return { picked: shuffle(picked), seen: [...seen, ...picked.map((q) => q.id)].slice(-3000) };
}
