"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";

const SUBJECTS = [
  { value: "Matematika", label: "Matematika", emoji: "🔢", color: "var(--kid-blue)" },
  { value: "Bahasa Indonesia", label: "Bahasa Indonesia", emoji: "📖", color: "var(--kid-pink)" },
  { value: "English", label: "Bahasa Inggris", emoji: "🔤", color: "var(--kid-yellow)" },
  { value: "IPAS", label: "IPAS (Sains)", emoji: "🔬", color: "var(--kid-green)" },
  { value: "Pendidikan Pancasila", label: "Pendidikan Pancasila", emoji: "🦅", color: "var(--kid-orange)" },
  { value: "Seni & Budaya", label: "Seni & Budaya", emoji: "🎨", color: "var(--kid-purple)" },
];

const COUNTS = [
  { value: "5", label: "5 soal", hint: "Cepat" },
  { value: "10", label: "10 soal", hint: "Santai" },
  { value: "20", label: "20 soal", hint: "Seru" },
  { value: "50", label: "50 soal", hint: "Jagoan" },
];

function bubbleStyle(color: string, active: boolean): CSSProperties {
  const base = { "--c": color } as CSSProperties;
  if (active) {
    return { ...base, transform: "scale(1.08)", outline: "4px solid var(--foreground)", outlineOffset: "4px" };
  }
  return { ...base, opacity: 0.85 };
}

export default function LatihanSetup() {
  const router = useRouter();
  const [studentName, setStudentName] = useState("Banafsha");
  const [subject, setSubject] = useState("Matematika");
  const [questionCount, setQuestionCount] = useState("10");
  const [level, setLevel] = useState("buku");
  const [mode, setMode] = useState("pintar");
  const [loading, setLoading] = useState(false);
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    async function loadNames() {
      let local: string[] = [];
      try {
        local = JSON.parse(localStorage.getItem("banafsha-names") || "[]");
      } catch {
        local = [];
      }
      const { data } = await supabase.from("quiz_attempts").select("student_name").order("created_at", { ascending: false }).limit(500);
      const fromDb = (data || []).map((r: { student_name: string | null }) => (r.student_name || "").trim());
      setNames([...new Set([...local, ...fromDb].filter((n) => n && n !== "Siswa"))].slice(0, 12));
    }
    loadNames();
  }, []);

  function handleStart() {
    setLoading(true);
    try {
      const mine = studentName.trim();
      const saved: string[] = JSON.parse(localStorage.getItem("banafsha-names") || "[]");
      localStorage.setItem("banafsha-names", JSON.stringify([mine, ...saved.filter((n) => n !== mine)].slice(0, 20)));
    } catch {
      // abaikan jika penyimpanan browser tidak tersedia
    }
    // Menuju halaman quiz yang ada Nyawa & Timernya
    const params = new URLSearchParams({ subject, count: questionCount, student: studentName.trim(), level, mode });
    router.push("/analytics/quiz?" + params.toString());
  }

  return (
    <div className="mx-auto mt-2 max-w-4xl space-y-8 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-center gap-4 text-center sm:justify-start sm:text-left">
        <span className="kid-owl text-6xl" aria-hidden="true">🎮</span>
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Latihan Interaktif</h1>
          <p className="mt-1 text-lg text-muted-foreground">Pilih pelajaran, pilih jumlah soal, lalu mulai!</p>
        </div>
      </div>

      <div className="rounded-3xl bg-card p-6 shadow-sm">
        <label htmlFor="nama" className="mb-2 block text-lg font-bold">1. Siapa namamu?</label>
        <input
          id="nama"
          type="text"
          value={studentName}
          onChange={(e) => setStudentName(e.target.value)}
          placeholder="Tulis namamu di sini"
          className="w-full rounded-2xl border-2 border-border bg-background p-3 text-lg outline-none focus:border-primary"
        />
        {names.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium text-muted-foreground">Atau pilih namamu:</p>
            <div className="flex flex-wrap gap-2">
              {names.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStudentName(n)}
                  className={"rounded-full border-2 px-4 py-1 font-bold transition hover:-translate-y-0.5 " + (studentName === n ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background")}
                >
                  👤 {n}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <section className="rounded-3xl bg-card p-6 shadow-sm" aria-labelledby="pilih-pelajaran">
        <h2 id="pilih-pelajaran" className="mb-5 text-lg font-bold">2. Mau belajar apa hari ini?</h2>
        <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 pb-3 sm:grid-cols-3">
          {SUBJECTS.map((s) => {
            const active = subject === s.value;
            return (
              <button
                key={s.value}
                type="button"
                aria-pressed={active}
                onClick={() => setSubject(s.value)}
                className="kid-bubble relative"
                style={bubbleStyle(s.color, active)}
              >
                {active ? (
                  <span className="absolute -right-1 -top-1 flex size-9 items-center justify-center rounded-full bg-white text-xl shadow" aria-hidden="true">✅</span>
                ) : null}
                <span className="kid-emoji" aria-hidden="true">{s.emoji}</span>
                <span className="text-[0.95rem]">{s.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl bg-card p-6 shadow-sm" aria-labelledby="pilih-jumlah">
        <h2 id="pilih-jumlah" className="mb-4 text-lg font-bold">3. Berapa soal?</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COUNTS.map((c) => {
            const active = questionCount === c.value;
            const cls = active
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background";
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={active}
                onClick={() => setQuestionCount(c.value)}
                className={"rounded-2xl border-2 p-4 text-center font-bold transition hover:-translate-y-0.5 " + cls}
              >
                <span className="block text-xl">{c.label}</span>
                <span className="text-sm font-medium opacity-80">{c.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      {subject === "Matematika" && (
        <section className="rounded-3xl bg-card p-6 shadow-sm" aria-labelledby="pilih-tingkat">
          <h2 id="pilih-tingkat" className="mb-4 text-lg font-bold">4. Pilih tingkat</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { v: "buku", t: "📘 Sesuai buku Kelas 2", h: "Tambah dan kurang sampai 20" },
              { v: "semua", t: "🚀 Pengayaan", h: "Termasuk tambah dan kurang sampai 100" },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                aria-pressed={level === o.v}
                onClick={() => setLevel(o.v)}
                className={"rounded-2xl border-2 p-4 text-center font-bold transition hover:-translate-y-0.5 " + (level === o.v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background")}
              >
                <span className="block text-lg">{o.t}</span>
                <span className="text-sm font-medium opacity-80">{o.h}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-3xl bg-card p-6 shadow-sm" aria-labelledby="pilih-cara">
        <h2 id="pilih-cara" className="mb-4 text-lg font-bold">{subject === "Matematika" ? "5" : "4"}. Cara latihan</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            { v: "pintar", t: "🧠 Latihan Pintar", h: "Mengulang soal yang pernah salah dan memperbanyak materi yang masih lemah" },
            { v: "biasa", t: "🎲 Acak Biasa", h: "Soal dipilih acak, tanpa mengulang" },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              aria-pressed={mode === o.v}
              onClick={() => setMode(o.v)}
              className={"rounded-2xl border-2 p-4 text-center font-bold transition hover:-translate-y-0.5 " + (mode === o.v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background")}
            >
              <span className="block text-lg">{o.t}</span>
              <span className="text-sm font-medium opacity-80">{o.h}</span>
            </button>
          ))}
        </div>
      </section>

      <p className="rounded-2xl bg-secondary p-4 text-center font-medium text-secondary-foreground">
        💡 Setelah menjawab tiap soal, kamu langsung tahu jawaban yang benar dan penjelasannya.
      </p>

      <button
        type="button"
        onClick={handleStart}
        disabled={loading || !studentName.trim()}
        className="w-full rounded-full bg-primary px-8 py-4 text-2xl font-bold text-primary-foreground transition hover:-translate-y-1 disabled:opacity-60"
      >
        {loading ? "Sebentar ya…" : "▶ Ayo mulai!"}
      </button>
    </div>
  );
}
