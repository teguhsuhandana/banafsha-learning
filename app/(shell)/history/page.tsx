"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AlertCircle, CheckCircle2, History } from "lucide-react";

type Result = { student_name: string; subject: string; skill_id: string | null; is_correct: boolean };
type Tally = { total: number; correct: number };

const SUBJECT_EMOJI: Record<string, string> = {
  Matematika: "🔢", "Bahasa Indonesia": "📖", English: "🔤", IPAS: "🔬", "Pendidikan Pancasila": "🦅", "Seni & Budaya": "🎨",
};

function statusOf(t: Tally) {
  const pct = Math.round((t.correct / t.total) * 100);
  if (t.total < 3) return { pct, label: "Baru mulai", tone: "bg-muted text-muted-foreground", bar: "var(--kid-blue)", weak: false };
  if (pct < 70) return { pct, label: "Perlu pendalaman", tone: "bg-rose-100 text-rose-700", bar: "var(--kid-pink)", weak: true };
  if (pct < 85) return { pct, label: "Makin pintar", tone: "bg-amber-100 text-amber-700", bar: "var(--kid-yellow)", weak: false };
  return { pct, label: "Hebat", tone: "bg-green-100 text-green-700", bar: "var(--kid-green)", weak: false };
}

export default function HistoryPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [skillNames, setSkillNames] = useState<Record<string, string>>({});
  const [noTable, setNoTable] = useState(false);
  const [student, setStudent] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      // 1. Ambil riwayat nilai
      const { data: attempts } = await supabase
        .from("quiz_attempts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);
      
      if (attempts) setHistory(attempts);

      // 2. Ambil riwayat kesalahan (miskonsepsi)
      const { data: errors } = await supabase
        .from("mistakes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(15); // Ambil 15 kesalahan terakhir
        
      if (errors) setMistakes(errors);
      
      const { data: skills } = await supabase.from("skills").select("skill_id, name");
      setSkillNames(Object.fromEntries((skills || []).map((k: any) => [k.skill_id, k.name])));

      const res = await supabase
        .from("question_results")
        .select("student_name, subject, skill_id, is_correct")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (res.error) setNoTable(true);
      else setResults((res.data || []) as Result[]);

      setLoading(false);
    }
    fetchHistory();
  }, []);

  const students = [...new Set(results.map((x) => x.student_name))];
  const shown = student ? results.filter((x) => x.student_name === student) : results;
  const bySubject = new Map<string, Map<string, Tally>>();
  shown.forEach((x) => {
    const key = x.skill_id || "-";
    const skills = bySubject.get(x.subject) ?? new Map<string, Tally>();
    const t = skills.get(key) ?? { total: 0, correct: 0 };
    t.total += 1;
    if (x.is_correct) t.correct += 1;
    skills.set(key, t);
    bySubject.set(x.subject, skills);
  });

  if (loading) return <div className="p-8 text-center mt-10">Memuat riwayat...</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto mt-4 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">🏆 Riwayat Belajar</h1>
        <p className="text-muted-foreground mt-1">Pantau skor dan pelajari kembali kesalahan yang pernah dibuat.</p>
      </div>

      {/* PETA MATERI PER MAPEL */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-2">
          <h2 className="text-xl font-bold text-foreground">🧭 Peta Materi per Mapel</h2>
          {students.length > 1 && (
            <select value={student} onChange={(e) => setStudent(e.target.value)} className="rounded-2xl border bg-card px-3 py-2 text-sm">
              <option value="">Semua nama</option>
              {students.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          )}
        </div>

        {noTable ? (
          <p className="rounded-3xl bg-amber-100 p-4 text-amber-800">
            Rincian per materi belum aktif. Jalankan dulu perintah dari file docs/langkah-supabase-aman.sql di Supabase.
          </p>
        ) : bySubject.size === 0 ? (
          <p className="rounded-3xl bg-card p-6 text-center text-muted-foreground">
            Belum ada data. Rincian materi muncul setelah mengerjakan Latihan Interaktif. Riwayat lama hanya punya skor per mapel.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {[...bySubject.entries()].map(([subject, skills]) => {
              const rows = [...skills.entries()]
                .map(([id, t]) => ({ id, t, st: statusOf(t) }))
                .sort((a, b) => a.st.pct - b.st.pct);
              const total = rows.reduce((n, x) => n + x.t.total, 0);
              const correct = rows.reduce((n, x) => n + x.t.correct, 0);
              const focus = rows.filter((x) => x.st.weak).slice(0, 3);
              return (
                <div key={subject} className="rounded-3xl bg-card p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-lg font-bold">{SUBJECT_EMOJI[subject] ?? "📘"} {subject}</h3>
                    <span className="text-sm font-bold text-muted-foreground">{correct} dari {total} benar ({Math.round((correct / total) * 100)}%)</span>
                  </div>
                  <div className="space-y-3">
                    {rows.map(({ id, t, st }) => (
                      <div key={id}>
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-medium">{skillNames[id] ?? (id === "-" ? "Materi lain" : id)}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${st.tone}`}>{st.label}</span>
                        </div>
                        <div className="mt-1 h-2.5 rounded-full bg-muted">
                          <div className="h-2.5 rounded-full" style={{ width: `${Math.max(st.pct, 4)}%`, background: st.bar }} />
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{t.correct} dari {t.total} soal benar ({st.pct}%)</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 rounded-2xl bg-secondary p-3 text-sm font-medium text-secondary-foreground">
                    {focus.length > 0
                      ? "👉 Perlu latihan lagi: " + focus.map((x) => skillNames[x.id] ?? x.id).join(", ")
                      : "✅ Materi yang sudah dicoba cukup baik. Lanjutkan ke materi baru."}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* KOLOM KIRI: Riwayat Skor */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b pb-2">
            <History className="text-primary" />
            <h2 className="text-xl font-bold text-foreground">Sesi Latihan Terakhir</h2>
          </div>
          
          <div className="bg-card border rounded-3xl shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted border-b">
                  <th className="p-4 font-semibold text-muted-foreground text-sm">Tanggal</th>
                  <th className="p-4 font-semibold text-muted-foreground text-sm">Mapel</th>
                  <th className="p-4 font-semibold text-muted-foreground text-sm">Skor</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-muted-foreground">Belum ada riwayat.</td>
                  </tr>
                ) : (
                  history.map((h, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-muted">
                      <td className="p-4 text-foreground text-sm">{new Date(h.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</td>
                      <td className="p-4 font-medium text-foreground text-sm">{h.subject}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${h.score_pct >= 80 ? 'bg-green-100 text-green-700' : (h.score_pct >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700')}`}>
                          {h.score_pct}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* KOLOM KANAN: Analisis Kesalahan (Miskonsepsi) */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b pb-2">
            <AlertCircle className="text-red-500" />
            <h2 className="text-xl font-bold text-foreground">Analisis Kesalahan Terakhir</h2>
          </div>
          
          <div className="space-y-3">
            {mistakes.length === 0 ? (
              <div className="bg-green-50 border border-green-200 text-green-700 p-6 rounded-3xl flex items-center gap-3">
                <CheckCircle2 size={32} />
                <p className="font-medium">Luar biasa! Belum ada kesalahan yang tercatat. Pertahankan!</p>
              </div>
            ) : (
              mistakes.map((m, i) => (
                <div key={i} className="bg-card border-l-4 border-l-red-500 p-4 rounded-r-xl shadow-sm">
                  <p className="font-medium text-foreground text-sm mb-3">{m.question_prompt}</p>
                  <div className="flex flex-col gap-1 text-xs">
                    <p className="text-muted-foreground">Mapel: <span className="font-semibold text-foreground">{m.subject}</span></p>
                    <p className="text-red-600">Jawaban Anak: <span className="font-bold">{m.wrong_answer}</span></p>
                    <p className="text-green-600">Jawaban Benar: <span className="font-bold">{m.correct_answer}</span></p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
