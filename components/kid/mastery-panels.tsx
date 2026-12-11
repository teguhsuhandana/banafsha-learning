"use client";

import Link from "next/link";
import { LEVEL_INFO, computeMastery, dayKey, percentOf, type Level, type ResultRow, type SkillMastery } from "@/lib/mastery";
import { StackedBar } from "@/components/kid/charts";
import { skillLabel } from "@/lib/skill-label";

export const SUBJECT_EMOJI: Record<string, string> = {
  Matematika: "🔢", "Bahasa Indonesia": "📖", English: "🔤", IPAS: "🔬", "Pendidikan Pancasila": "🦅", "Seni & Budaya": "🎨",
};

const fmt = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const LEVELS: Level[] = ["dikuasai", "berkembang", "perlu", "baru"];

export function countLevels(ms: SkillMastery[]) {
  return LEVELS.map((l) => ({ label: LEVEL_INFO[l].emoji + " " + LEVEL_INFO[l].label, count: ms.filter((m) => m.level === l).length, color: LEVEL_INFO[l].color }));
}

export function MasterySummary({ masteries }: { masteries: SkillMastery[] }) {
  return <StackedBar segments={countLevels(masteries)} />;
}

/** Penjelasan arti persen dan tingkat penguasaan, untuk anak dan orang tua. */
export function HowToRead() {
  return (
    <details className="rounded-3xl bg-card p-4 text-sm shadow-sm">
      <summary className="cursor-pointer font-bold">❓ Apa arti persen dan tingkat ini?</summary>
      <div className="mt-3 space-y-2 text-muted-foreground">
        <p><b>Persen benar</b> = jumlah soal yang dijawab benar dibagi jumlah soal yang dijawab, dikali 100. Contoh: 8 benar dari 10 soal = 80%.</p>
        <p><b>Tingkat materi</b> dinilai dari <b>10 soal terakhir</b> pada materi itu, bukan dari satu kali latihan, supaya adil dan tidak kebetulan.</p>
        <ul className="list-disc space-y-1 ps-5">
          {LEVELS.map((l) => (
            <li key={l}><b>{LEVEL_INFO[l].emoji} {LEVEL_INFO[l].label}:</b> {LEVEL_INFO[l].meaning}</li>
          ))}
        </ul>
        <p><b>Jadwal ulang</b> mengikuti jarak 1, 3, 7, 14, lalu 30 hari. Kalau hasil hari itu bagus (80% ke atas), jaraknya makin panjang. Kalau kurang, kembali lebih dekat.</p>
      </div>
    </details>
  );
}

const TREND = { naik: "📈 naik", turun: "📉 turun", tetap: "➖ tetap" } as const;

export function MasteryMap({ rows, skillNames }: { rows: ResultRow[]; skillNames: Record<string, string> }) {
  const all = computeMastery(rows);
  const subjects = [...new Set(all.map((m) => m.subject))];
  if (subjects.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {subjects.map((subject) => {
        const list = all.filter((m) => m.subject === subject).sort((a, b) => a.recentAccuracy - b.recentAccuracy);
        const total = list.reduce((n, m) => n + m.total, 0);
        const correct = list.reduce((n, m) => n + m.correct, 0);
        const weak = list.filter((m) => m.level === "perlu").slice(0, 3);
        return (
          <div key={subject} className="rounded-3xl bg-card p-5 shadow-sm">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
              <h3 className="text-lg font-bold">{SUBJECT_EMOJI[subject] ?? "📘"} {subject}</h3>
              <span className="text-sm font-bold text-muted-foreground">{correct} dari {total} soal benar ({percentOf(correct, total)}%)</span>
            </div>
            <div className="mb-3"><MasterySummary masteries={list} /></div>
            <div className="space-y-3">
              {list.map((m) => {
                const info = LEVEL_INFO[m.level];
                return (
                  <div key={m.skillId}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium">{skillLabel(m.skillId, skillNames)}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${info.tone}`}>{info.emoji} {info.label}</span>
                    </div>
                    <div className="mt-1 h-2.5 rounded-full bg-muted">
                      <div className="h-2.5 rounded-full" style={{ width: `${Math.max(m.recentAccuracy, 4)}%`, background: info.color }} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      10 soal terakhir: {m.recentAccuracy}% benar • seluruhnya {m.correct}/{m.total} • terakhir {fmt(m.lastAt)}
                      {m.trend ? " • " + TREND[m.trend] : ""} • {m.dueNow ? "⏰ waktunya diulang" : "ulang lagi " + fmt(m.nextReview)}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 rounded-2xl bg-secondary p-3 text-sm font-medium text-secondary-foreground">
              {weak.length > 0
                ? "👉 Perlu pendalaman: " + weak.map((m) => skillLabel(m.skillId, skillNames)).join(", ")
                : "✅ Tidak ada materi yang perlu pendalaman saat ini."}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/** Jurnal belajar otomatis: ringkasan tiap hari belajar. */
export function LearningJournal({ rows, skillNames, days = 7 }: { rows: ResultRow[]; skillNames: Record<string, string>; days?: number }) {
  const byDay = new Map<string, ResultRow[]>();
  for (const r of rows) {
    const k = dayKey(new Date(r.created_at));
    byDay.set(k, [...(byDay.get(k) ?? []), r]);
  }
  const keys = [...byDay.keys()].sort().reverse().slice(0, days);
  if (keys.length === 0) return null;
  return (
    <div className="space-y-3">
      {keys.map((k) => {
        const list = byDay.get(k)!;
        const ok = list.filter((r) => r.is_correct).length;
        const perSkill = new Map<string, { t: number; c: number }>();
        list.forEach((r) => {
          const id = r.skill_id || "-";
          const v = perSkill.get(id) ?? { t: 0, c: 0 };
          v.t += 1;
          if (r.is_correct) v.c += 1;
          perSkill.set(id, v);
        });
        const name = (id: string) => skillLabel(id, skillNames);
        const strong = [...perSkill].filter(([, v]) => v.t >= 3 && v.c / v.t >= 0.85).map(([id]) => name(id));
        const weak = [...perSkill].filter(([, v]) => v.t >= 3 && v.c / v.t < 0.6).map(([id]) => name(id));
        const subjects = [...new Set(list.map((r) => r.subject))];
        return (
          <div key={k} className="rounded-3xl bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="font-bold">📅 {new Date(k + "T12:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</p>
              <p className="text-sm font-bold text-muted-foreground">{ok} dari {list.length} benar ({percentOf(ok, list.length)}%)</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Belajar: {subjects.map((s) => (SUBJECT_EMOJI[s] ?? "") + " " + s).join(", ")}</p>
            {strong.length > 0 && <p className="mt-1 text-sm text-green-700">🌟 Menguat: {strong.join(", ")}</p>}
            {weak.length > 0 && <p className="mt-1 text-sm text-rose-700">💪 Perlu diulang: {weak.join(", ")}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function PracticeButton({ children = "🧠 Mulai Latihan Pintar" }: { children?: React.ReactNode }) {
  return (
    <Link href="/analytics" className="inline-block rounded-full bg-primary px-6 py-2 font-bold text-primary-foreground shadow-[0_4px_0] shadow-primary/50 hover:-translate-y-0.5">
      {children}
    </Link>
  );
}
