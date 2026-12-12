// Lencana diturunkan dari riwayat latihan. Tidak butuh tabel baru.
import { dayKey, type ResultRow, type SkillMastery } from "./mastery";

export type Badge = { id: string; emoji: string; title: string; hint: string; earned: boolean; progress: string };

export function computeBadges(attempts: { created_at: string; score_pct: number }[], results: ResultRow[], masteries: SkillMastery[]): Badge[] {
  const sessions = attempts.length;
  const correct = results.filter((r) => r.is_correct).length;
  const days = [...new Set(attempts.map((a) => dayKey(new Date(a.created_at))))].sort();
  let streak = 0;
  let best = 0;
  let prev: Date | null = null;
  for (const d of days) {
    const cur = new Date(d + "T12:00:00");
    streak = prev && Math.round((cur.getTime() - prev.getTime()) / 86_400_000) === 1 ? streak + 1 : 1;
    best = Math.max(best, streak);
    prev = cur;
  }
  const perfect = attempts.filter((a) => a.score_pct === 100).length;
  const mastered = masteries.filter((m) => m.level === "dikuasai").length;
  const mk = (id: string, emoji: string, title: string, hint: string, have: number, need: number): Badge => ({
    id, emoji, title, hint, earned: have >= need, progress: Math.min(have, need) + "/" + need,
  });
  return [
    mk("mulai", "🌱", "Langkah Pertama", "Selesaikan 1 latihan", sessions, 1),
    mk("lima", "🎯", "Rajin Berlatih", "Selesaikan 5 latihan", sessions, 5),
    mk("sepuluh", "🚀", "Pelari Cepat", "Selesaikan 10 latihan", sessions, 10),
    mk("seratus", "⭐", "Bintang 100", "Jawab 100 soal dengan benar", correct, 100),
    mk("sempurna", "💯", "Nilai Sempurna", "Dapat nilai 100 satu kali", perfect, 1),
    mk("tiga-hari", "🔥", "3 Hari Berturut", "Belajar 3 hari berturut-turut", best, 3),
    mk("tujuh-hari", "🏆", "Seminggu Penuh", "Belajar 7 hari berturut-turut", best, 7),
    mk("juara", "🌟", "Ahli Materi", "Kuasai 1 materi sampai tingkat Dikuasai", mastered, 1),
  ];
}
