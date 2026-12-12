"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { ScoreBars, ScoreLegend } from "@/components/kid/charts";
import { HowToRead, MasterySummary, PracticeButton, SUBJECT_EMOJI } from "@/components/kid/mastery-panels";
import { skillLabel } from "@/lib/skill-label";
import { computeBadges } from "@/lib/badges";
import { LEVEL_INFO, computeMastery, percentOf, type ResultRow } from "@/lib/mastery";

type Attempt = { score_pct: number; subject: string | null; created_at: string; correct_count: number; total_questions: number };

const MENU = [
  { href: "/analytics", emoji: "🎮", title: "Latihan Interaktif", color: "var(--kid-yellow)" },
  { href: "/skills", emoji: "🧩", title: "Katalog Keterampilan", color: "var(--kid-pink)" },
  { href: "/tasks", emoji: "📚", title: "Bank Soal", color: "var(--kid-blue)" },
  { href: "/print", emoji: "🖨️", title: "Cetak Lembar Soal", color: "var(--kid-green)" },
  { href: "/history", emoji: "🏆", title: "Riwayat Belajar", color: "var(--kid-purple)" },
  { href: "/generator", emoji: "✨", title: "Buat Soal Baru", color: "var(--kid-orange)" },
];

export default function DashboardPage() {
  const [stats, setStats] = useState({ questions: 0, skills: 0, attempts: 0 });
  const [recent, setRecent] = useState<Attempt[]>([]);
  const [allAttempts, setAllAttempts] = useState<Attempt[]>([]);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [skillNames, setSkillNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const { count: qCount } = await supabase.from("questions").select("*", { count: "exact", head: true });
      const { count: sCount } = await supabase.from("skills").select("*", { count: "exact", head: true });
      const { count: aCount } = await supabase.from("quiz_attempts").select("*", { count: "exact", head: true });
      setStats({ questions: qCount || 0, skills: sCount || 0, attempts: aCount || 0 });

      const { data: attempts } = await supabase
        .from("quiz_attempts")
        .select("score_pct, subject, created_at, correct_count, total_questions")
        .order("created_at", { ascending: false })
        .limit(2000);
      const list = (attempts || []) as Attempt[];
      setAllAttempts(list);
      setRecent(list.slice(0, 8).reverse());

      const { data: skills } = await supabase.from("skills").select("skill_id, name");
      setSkillNames(Object.fromEntries((skills || []).map((k: any) => [k.skill_id, k.name])));

      const res = await supabase
        .from("question_results")
        .select("student_name, subject, skill_id, question_id, is_correct, created_at")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (!res.error) setResults((res.data || []) as ResultRow[]);
      setLoading(false);
    }
    fetchData();
  }, []);

  const masteries = computeMastery(results);
  const badges = computeBadges(allAttempts, results, masteries);
  const weak = masteries.filter((m) => m.level === "perlu").sort((a, b) => a.recentAccuracy - b.recentAccuracy).slice(0, 3);
  const due = masteries.filter((m) => m.dueNow && m.level !== "perlu" && m.level !== "baru").slice(0, 3);

  // Persen per mapel dihitung dari JUMLAH SOAL (bukan rata-rata nilai), jadi latihan panjang lebih berbobot.
  const bySubject = new Map<string, { c: number; t: number; n: number }>();
  allAttempts.forEach((a) => {
    if (!a.subject || a.subject === "ALL") return;
    const v = bySubject.get(a.subject) ?? { c: 0, t: 0, n: 0 };
    v.c += a.correct_count;
    v.t += a.total_questions;
    v.n += 1;
    bySubject.set(a.subject, v);
  });

  const statCards = [
    { label: "Total Soal", value: stats.questions, emoji: "📝", color: "var(--kid-blue)" },
    { label: "Keterampilan", value: stats.skills, emoji: "🎯", color: "var(--kid-green)" },
    { label: "Sesi Latihan", value: stats.attempts, emoji: "⭐", color: "var(--kid-pink)" },
  ];

  return (
    <div className="mx-auto mt-2 max-w-5xl space-y-8 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-center gap-4 text-center sm:justify-start sm:text-left">
        <span className="kid-owl text-6xl" aria-hidden>🦉</span>
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Halo, Banafsha! 👋</h1>
          <p className="mt-1 text-lg text-muted-foreground">Ayo belajar sambil bermain. Pilih petualanganmu hari ini!</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statCards.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-3xl border-b-[6px] bg-card p-5 shadow-sm" style={{ borderColor: s.color }}>
            <div className="flex size-14 items-center justify-center rounded-2xl text-3xl" style={{ background: `color-mix(in oklch, ${s.color} 25%, white)` }}>{s.emoji}</div>
            <div>
              <p className="font-medium text-muted-foreground">{s.label}</p>
              <p className="text-3xl font-bold">{loading ? "…" : s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section aria-labelledby="mulai">
        <h2 id="mulai" className="mb-5 text-center text-2xl font-bold">Mulai Belajar</h2>
        <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 pb-3 sm:grid-cols-3 lg:grid-cols-6">
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} className="kid-bubble" style={{ "--c": m.color } as CSSProperties}>
              <span className="kid-emoji" aria-hidden>{m.emoji}</span>
              <span className="text-[0.95rem]">{m.title}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="text-xl font-bold">📈 Nilai 8 latihan terakhir</h2>
          <p className="mb-4 text-sm text-muted-foreground">Setiap batang = satu latihan. Persen = soal benar dibagi semua soal di latihan itu. Sentuh batang untuk melihat rinciannya.</p>
          {recent.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-5xl" aria-hidden>🌱</p>
              <p className="mt-2 text-muted-foreground">Belum ada latihan. Yuk mulai yang pertama!</p>
              <div className="mt-4"><PracticeButton>Mulai latihan</PracticeButton></div>
            </div>
          ) : (
            <>
              <ScoreBars
                items={recent.map((a) => ({
                  label: new Date(a.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
                  sub: SUBJECT_EMOJI[a.subject ?? ""] ?? "📘",
                  pct: a.score_pct,
                  note: (a.subject ?? "Campuran") + ": " + a.correct_count + " dari " + a.total_questions + " soal benar",
                }))}
              />
              <ScoreLegend />
            </>
          )}
        </div>

        <div className="rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="text-xl font-bold">🧠 Seberapa paham kamu?</h2>
          {masteries.length > 0 ? (
            <>
              <p className="mb-3 text-sm text-muted-foreground">Setiap materi dinilai dari 10 soal terakhirnya. Ini jumlah materi di tiap tingkat:</p>
              <MasterySummary masteries={masteries} />
              <div className="mt-4 space-y-2 text-sm">
                {weak.length > 0 && (
                  <p className="rounded-2xl bg-rose-100 p-3 text-rose-800">
                    {LEVEL_INFO.perlu.emoji} <b>Perlu latihan:</b> {weak.map((m) => skillLabel(m.skillId, skillNames)).join(", ")}
                  </p>
                )}
                {due.length > 0 && (
                  <p className="rounded-2xl bg-amber-100 p-3 text-amber-800">
                    ⏰ <b>Waktunya mengulang:</b> {due.map((m) => skillLabel(m.skillId, skillNames)).join(", ")}
                  </p>
                )}
                {weak.length === 0 && due.length === 0 && <p className="rounded-2xl bg-green-100 p-3 text-green-800">✅ Hebat! Belum ada yang perlu diulang sekarang.</p>}
              </div>
              <div className="mt-4"><PracticeButton /></div>
            </>
          ) : bySubject.size > 0 ? (
            <>
              <p className="mb-3 text-sm text-muted-foreground">Persen benar tiap mapel, dihitung dari seluruh soal yang pernah dijawab. Rincian per materi muncul setelah latihan berikutnya.</p>
              <div className="space-y-3">
                {[...bySubject.entries()].map(([subject, v]) => (
                  <div key={subject} className="rounded-2xl bg-muted p-3">
                    <div className="flex justify-between font-bold"><span>{SUBJECT_EMOJI[subject] ?? "📘"} {subject}</span><span>{percentOf(v.c, v.t)}%</span></div>
                    <p className="text-xs text-muted-foreground">{v.c} dari {v.t} soal benar dalam {v.n} latihan</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="py-8 text-center text-muted-foreground">Kerjakan beberapa latihan dulu, nanti hasilnya muncul di sini.</p>
          )}
        </div>
      </div>

      <section className="rounded-3xl bg-card p-6 shadow-sm">
        <h2 className="text-xl font-bold">🏅 Lencana Kamu</h2>
        <p className="mb-4 text-sm text-muted-foreground">Kumpulkan lencana dengan rajin berlatih. Yang masih abu-abu belum didapat.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {badges.map((b) => (
            <div key={b.id} className={"rounded-2xl p-3 text-center " + (b.earned ? "bg-secondary" : "bg-muted opacity-60")}>
              <div className={"text-4xl " + (b.earned ? "" : "grayscale")} aria-hidden>{b.emoji}</div>
              <p className="mt-1 text-sm font-bold">{b.title}</p>
              <p className="text-xs text-muted-foreground">{b.earned ? "Didapat! 🎉" : b.hint + " (" + b.progress + ")"}</p>
            </div>
          ))}
        </div>
      </section>

      <HowToRead />
    </div>
  );
}
