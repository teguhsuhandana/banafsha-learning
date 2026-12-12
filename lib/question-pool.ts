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

/** Pola soal: kalimat yang sama setelah angka diganti #. Dipakai agar satu kuis tidak penuh dengan pola yang sama. */
export function templateKey(prompt: string): string {
  return String(prompt ?? "")
    .toLowerCase()
    .replace(/(\d)\s*[-−–]\s*(\d)/g, "$1 kurang $2")
    .replace(/(\d)\s*\+\s*(\d)/g, "$1 tambah $2")
    .replace(/(\d)\s*[×x*]\s*(\d)/g, "$1 kali $2")
    .replace(/\d+/g, "#")
    .replace(/[^\p{L}#\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Batas jumlah soal berpola sama dalam satu kuis: 10 soal maksimal 2 per pola. */
export function templateCap(count: number): number {
  return Math.min(6, Math.max(1, Math.floor(count / 5)));
}

/** Urutkan: soal yang paling jarang muncul didahulukan; soal yang sudah sering muncul "ditarik" ke belakang. */
function leastExposedFirst<T extends PoolQuestion>(list: T[], exposure?: Map<string, number>): T[] {
  const shuffled = shuffle(list);
  if (!exposure || exposure.size === 0) return shuffled;
  const bucket = (q: T) => Math.min(exposure.get(q.id) ?? 0, 3);
  return shuffled
    .map((q, i) => ({ q, i }))
    .sort((a, b) => bucket(a.q) - bucket(b.q) || a.i - b.i)
    .map((x) => x.q);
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
  exposure?: Map<string, number>,
): { picked: T[]; seen: string[] } {
  let seen = seenIds;
  let fresh = pool.filter((q) => !seen.includes(q.id));
  if (fresh.length < count) {
    seen = [];
    fresh = pool;
  }

  const groups = new Map<string, T[]>();
  for (const q of leastExposedFirst(fresh, exposure)) {
    const key = String(q.skill_id ?? "-");
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  const queues = shuffle([...groups.values()]);

  const cap = templateCap(count);
  const used = new Map<string, number>();
  const picked: T[] = [];
  const skipped: T[] = [];
  while (picked.length < count && queues.some((g) => g.length > 0)) {
    for (const group of queues) {
      const next = group.shift();
      if (!next) continue;
      const tpl = templateKey(String(next.prompt ?? ""));
      if ((used.get(tpl) ?? 0) >= cap) {
        skipped.push(next);
        continue;
      }
      used.set(tpl, (used.get(tpl) ?? 0) + 1);
      picked.push(next);
      if (picked.length >= count) break;
    }
  }
  // Kalau pola soal terlalu sedikit untuk mengisi kuis, sisanya diisi bergiliran antar-pola (bukan dari satu pola saja).
  const byTemplate = new Map<string, T[]>();
  for (const q of skipped) {
    const k = templateKey(String(q.prompt ?? ""));
    byTemplate.set(k, [...(byTemplate.get(k) ?? []), q]);
  }
  const rounds = shuffle([...byTemplate.values()]);
  while (picked.length < count && rounds.some((g) => g.length > 0)) {
    for (const g of rounds) {
      const next = g.shift();
      if (next) picked.push(next);
      if (picked.length >= count) break;
    }
  }
  return { picked: shuffle(picked), seen: [...seen, ...picked.map((q) => q.id)].slice(-3000) };
}

/** Soal tambah/kurang yang angkanya melebihi 20 (buku Matematika Kelas II Bab 2 hanya sampai 20). */
export function isBeyondBook(q: PoolQuestion): boolean {
  const skill = String(q.skill_id ?? "");
  const nums = (String(q.prompt ?? "") + " " + String(q.answer ?? "")).match(/\d+/g) ?? [];
  if (/^MTH-0[4-7]$/.test(skill)) return nums.some((n) => Number(n) > 20);
  if (/^MTH-0[1-3]$/.test(skill)) return nums.some((n) => Number(n) > 100) || /ratusan/i.test(String(q.prompt ?? ""));
  return false;
}

export type AdaptiveOptions = {
  exposure?: Map<string, number>;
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
  const cap = templateCap(count);
  const usedTpl = new Map<string, number>();
  due.forEach((q) => usedTpl.set(templateKey(String(q.prompt ?? "")), (usedTpl.get(templateKey(String(q.prompt ?? ""))) ?? 0) + 1));
  const perSkill = new Map<string, number>();
  due.forEach((q) => perSkill.set(String(q.skill_id ?? "-"), (perSkill.get(String(q.skill_id ?? "-")) ?? 0) + 1));

  while (picked.length < count && left.length > 0) {
    const weights = left.map((q) => {
      const skill = String(q.skill_id ?? "-");
      const base = opts.skillWeights[skill] ?? 2;
      const tplPenalty = (usedTpl.get(templateKey(String(q.prompt ?? ""))) ?? 0) >= cap ? 0.02 : 1;
      const seenBefore = 1 + 0.7 * (opts.exposure?.get(q.id) ?? 0);
      return Math.max(0.01, (base * difficultyFactor(q.difficulty) * tplPenalty) / ((1 + (perSkill.get(skill) ?? 0)) * seenBefore));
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
    const tk = templateKey(String(chosen.prompt ?? ""));
    usedTpl.set(tk, (usedTpl.get(tk) ?? 0) + 1);
    left.splice(idx, 1);
  }
  return { picked: shuffle(picked), seen: [...seen, ...picked.map((q) => q.id)].slice(-3000) };
}
