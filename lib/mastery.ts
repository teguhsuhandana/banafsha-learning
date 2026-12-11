// Mesin penguasaan materi: dari hasil tiap soal menjadi tingkat penguasaan, tren, dan jadwal ulang.
// Aturannya sengaja sederhana supaya bisa dijelaskan kepada orang tua.

export type ResultRow = {
  student_name: string;
  subject: string;
  skill_id: string | null;
  question_id: string | null;
  is_correct: boolean;
  created_at: string;
};

export type Level = "baru" | "perlu" | "berkembang" | "dikuasai";

export const LEVEL_INFO: Record<Level, { label: string; emoji: string; tone: string; color: string; meaning: string }> = {
  dikuasai: { label: "Dikuasai", emoji: "🌟", tone: "bg-green-100 text-green-700", color: "var(--kid-green)", meaning: "10 soal terakhir benar 85% atau lebih, minimal 10 soal dijawab, dan dikerjakan di 2 hari berbeda." },
  berkembang: { label: "Berkembang", emoji: "🚀", tone: "bg-amber-100 text-amber-700", color: "var(--kid-yellow)", meaning: "10 soal terakhir benar 70% sampai 84%, atau belum cukup bukti untuk disebut dikuasai." },
  perlu: { label: "Perlu pendalaman", emoji: "💪", tone: "bg-rose-100 text-rose-700", color: "var(--kid-pink)", meaning: "10 soal terakhir benar kurang dari 70%. Perlu diulang dan didampingi." },
  baru: { label: "Baru mulai", emoji: "🌱", tone: "bg-muted text-muted-foreground", color: "var(--kid-blue)", meaning: "Baru menjawab kurang dari 5 soal. Belum cukup data untuk menilai." },
};

export type SkillMastery = {
  subject: string;
  skillId: string;
  total: number;
  correct: number;
  recentAccuracy: number;
  recentCount: number;
  days: number;
  level: Level;
  trend: "naik" | "turun" | "tetap" | null;
  lastAt: Date;
  nextReview: Date;
  dueNow: boolean;
};

const DAY = 86_400_000;
// Jarak ulang (hari) makin panjang kalau materi makin kuat: 1, 3, 7, 14, 30.
export const REVIEW_DAYS = [1, 3, 7, 14, 30];

export function dayKey(d: Date): string {
  return d.toLocaleDateString("en-CA");
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

const pct = (correct: number, total: number) => (total === 0 ? 0 : Math.round((correct / total) * 100));

export function computeMastery(rows: ResultRow[], now: Date = new Date()): SkillMastery[] {
  const groups = new Map<string, ResultRow[]>();
  for (const r of rows) {
    const key = r.subject + "||" + (r.skill_id || "-");
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  const out: SkillMastery[] = [];
  for (const [key, list] of groups) {
    const [subject, skillId] = key.split("||");
    const sorted = [...list].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const total = sorted.length;
    const correct = sorted.filter((r) => r.is_correct).length;

    const recent = sorted.slice(-10);
    const recentAccuracy = pct(recent.filter((r) => r.is_correct).length, recent.length);

    const byDay = new Map<string, ResultRow[]>();
    for (const r of sorted) {
      const k = dayKey(new Date(r.created_at));
      byDay.set(k, [...(byDay.get(k) ?? []), r]);
    }
    const days = byDay.size;

    let level: Level;
    if (total < 5) level = "baru";
    else if (recentAccuracy >= 85 && total >= 10 && days >= 2) level = "dikuasai";
    else if (recentAccuracy >= 70) level = "berkembang";
    else level = "perlu";

    let trend: SkillMastery["trend"] = null;
    if (total >= 10) {
      const last5 = sorted.slice(-5);
      const prev5 = sorted.slice(-10, -5);
      const diff = pct(last5.filter((r) => r.is_correct).length, 5) - pct(prev5.filter((r) => r.is_correct).length, 5);
      trend = diff >= 10 ? "naik" : diff <= -10 ? "turun" : "tetap";
    }

    // Jadwal ulang ala kotak Leitner: hari bagus naik satu kotak, hari kurang bagus turun dua kotak.
    let box = 0;
    for (const dayRows of byDay.values()) {
      if (dayRows.length < 3) continue;
      const acc = dayRows.filter((r) => r.is_correct).length / dayRows.length;
      box = acc >= 0.8 ? Math.min(box + 1, REVIEW_DAYS.length - 1) : Math.max(box - 2, 0);
    }
    const lastAt = new Date(sorted[sorted.length - 1].created_at);
    const nextReview = new Date(startOfDay(lastAt).getTime() + REVIEW_DAYS[box] * DAY);

    out.push({ subject, skillId, total, correct, recentAccuracy, recentCount: recent.length, days, level, trend, lastAt, nextReview, dueNow: now.getTime() >= nextReview.getTime() });
  }
  return out;
}

/** Soal yang terakhir dijawab salah dan sudah lewat sekitar sehari: layak diulang. */
export function dueQuestionIds(rows: ResultRow[], now: Date = new Date()): Set<string> {
  const last = new Map<string, ResultRow>();
  for (const r of [...rows].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())) {
    if (r.question_id) last.set(r.question_id, r);
  }
  const due = new Set<string>();
  for (const [id, r] of last) {
    if (!r.is_correct && now.getTime() - new Date(r.created_at).getTime() >= 18 * 3_600_000) due.add(id);
  }
  return due;
}

/** Bobot pemilihan soal: materi lemah lebih sering muncul, materi kuat jarang. */
export function skillWeights(masteries: SkillMastery[]): Record<string, number> {
  const w: Record<string, number> = {};
  for (const m of masteries) {
    w[m.skillId] = m.level === "perlu" ? 3 : m.level === "berkembang" || m.level === "baru" ? 2 : m.dueNow ? 1.5 : 0.4;
  }
  return w;
}

export function accuracyOf(rows: ResultRow[], lastN = 30): number | null {
  const recent = [...rows].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()).slice(-lastN);
  return recent.length >= 5 ? pct(recent.filter((r) => r.is_correct).length, recent.length) : null;
}

export function percentOf(correct: number, total: number): number {
  return pct(correct, total);
}
