"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

type Score = { score_pct: number; subject: string | null; created_at: string };
type Mastery = { subject: string; avg: number; label: string; emoji: string; tone: string; sessions: number };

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
  const [recentScores, setRecentScores] = useState<Score[]>([]);
  const [mastery, setMastery] = useState<Mastery[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const { count: qCount } = await supabase.from("questions").select("*", { count: "exact", head: true });
      const { count: sCount } = await supabase.from("skills").select("*", { count: "exact", head: true });
      const { count: aCount } = await supabase.from("quiz_attempts").select("*", { count: "exact", head: true });
      setStats({ questions: qCount || 0, skills: sCount || 0, attempts: aCount || 0 });

      const { data: scores } = await supabase
        .from("quiz_attempts")
        .select("score_pct, subject, created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      if (scores) setRecentScores([...scores].reverse());

      const { data: allAttempts } = await supabase.from("quiz_attempts").select("subject, score_pct");
      if (allAttempts) {
        const map: Record<string, { total: number; count: number }> = {};
        allAttempts.forEach((a) => {
          if (a.subject === "ALL" || !a.subject) return;
          map[a.subject] ??= { total: 0, count: 0 };
          map[a.subject].total += a.score_pct;
          map[a.subject].count += 1;
        });
        const list: Mastery[] = Object.keys(map).map((subject) => {
          const avg = Math.round(map[subject].total / map[subject].count);
          let label = "Ayo latihan lagi";
          let emoji = "💪";
          let tone = "bg-rose-100 text-rose-700";
          if (avg >= 85) { label = "Hebat sekali!"; emoji = "🌟"; tone = "bg-green-100 text-green-700"; }
          else if (avg >= 70) { label = "Makin pintar"; emoji = "🚀"; tone = "bg-amber-100 text-amber-700"; }
          return { subject, avg, label, emoji, tone, sessions: map[subject].count };
        });
        setMastery(list.sort((a, b) => a.avg - b.avg));
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  const statCards = [
    { label: "Total Soal", value: stats.questions, emoji: "📝", color: "var(--kid-blue)" },
    { label: "Keterampilan", value: stats.skills, emoji: "🎯", color: "var(--kid-green)" },
    { label: "Sesi Latihan", value: stats.attempts, emoji: "⭐", color: "var(--kid-pink)" },
  ];

  return (
    <div className="mx-auto mt-2 max-w-5xl space-y-8 p-4 sm:p-8">
      {/* Sapaan */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-center sm:justify-start sm:text-left">
        <span className="kid-owl text-6xl" aria-hidden>🦉</span>
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Halo, Banafsha! 👋</h1>
          <p className="mt-1 text-lg text-muted-foreground">Ayo belajar sambil bermain. Pilih petualanganmu hari ini!</p>
        </div>
      </div>

      {/* Kartu statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="flex items-center gap-4 rounded-3xl border-b-[6px] bg-card p-5 shadow-sm"
            style={{ borderColor: s.color }}
          >
            <div className="flex size-14 items-center justify-center rounded-2xl text-3xl" style={{ background: `color-mix(in oklch, ${s.color} 25%, white)` }}>
              {s.emoji}
            </div>
            <div>
              <p className="font-medium text-muted-foreground">{s.label}</p>
              <p className="text-3xl font-bold">{loading ? "…" : s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Menu bulat */}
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
        {/* Grafik */}
        <div className="rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">📈 5 Latihan Terakhir</h2>
          {recentScores.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-5xl" aria-hidden>🌱</p>
              <p className="mt-2 text-muted-foreground">Belum ada latihan. Yuk mulai yang pertama!</p>
              <Link href="/analytics" className="mt-4 inline-block rounded-full bg-primary px-6 py-2 font-bold text-primary-foreground shadow-[0_4px_0] shadow-primary/50 hover:-translate-y-0.5">
                Mulai latihan
              </Link>
            </div>
          ) : (
            <div className="flex h-56 items-end justify-between gap-3 px-2 pt-6">
              {recentScores.map((s, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="relative flex h-full w-full max-w-[56px] flex-col justify-end rounded-t-2xl bg-muted">
                    <div
                      className="w-full rounded-t-2xl transition-all duration-700"
                      style={{
                        height: `${Math.max(s.score_pct, 5)}%`,
                        background: s.score_pct >= 80 ? "var(--kid-green)" : s.score_pct >= 60 ? "var(--kid-yellow)" : "var(--kid-pink)",
                      }}
                    />
                  </div>
                  <p className="text-sm font-bold">{s.score_pct}%</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pemahaman */}
        <div className="rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">🧠 Seberapa Paham Kamu?</h2>
          {loading ? (
            <p className="py-8 text-center text-muted-foreground">Sebentar ya, lagi dihitung…</p>
          ) : mastery.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">Kerjakan beberapa latihan dulu, nanti hasilnya muncul di sini.</p>
          ) : (
            <div className="space-y-3">
              {mastery.map((m) => (
                <div key={m.subject} className="flex items-center justify-between gap-3 rounded-2xl bg-muted p-4">
                  <div>
                    <p className="font-bold">{m.subject}</p>
                    <p className="text-sm text-muted-foreground">{m.sessions} kali latihan</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-bold">{m.avg}%</span>
                    <span className={`rounded-full px-3 py-1 text-sm font-bold ${m.tone}`}>{m.emoji} {m.label}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
