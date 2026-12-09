"use client";

import { useState, type CSSProperties } from "react";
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

export default function LatihanSetup() {
  const router = useRouter();
  const [studentName, setStudentName] = useState("Banafsha");
  const [subject, setSubject] = useState("Matematika");
  const [questionCount, setQuestionCount] = useState("10");
  const [loading, setLoading] = useState(false);

  function handleStart() {
    setLoading(true);
    // Menuju halaman quiz yang ada Nyawa & Timernya
    const params = new URLSearchParams({ subject, count: questionCount, student: studentName });
    router.push(`/analytics/quiz?${params.toString()}`);
  }

  return (
    <div className="mx-auto mt-2 max-w-4xl space-y-8 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-center gap-4 text-center sm:justify-start sm:text-left">
        <span className="kid-owl text-6xl" aria-hidden>🎮</span>
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Latihan Interaktif</h1>
          <p className="mt-1 text-lg text-muted-foreground">Pilih pelajaran, pilih jumlah soal, lalu mulai!</p>
        </div>
      </div>

      {/* Nama */}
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
      </div>

      {/* Pelajaran */}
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
                style={{ "--c": s.color, ...(active ? { transform: "scale(1.08)", outline: "4px solid var(--foreground)", outlineOffset: "4px" } : { opacity: 0.85 }) } as CSSProperties}
              >
                {active &&
