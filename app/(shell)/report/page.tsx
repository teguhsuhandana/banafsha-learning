"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ScoreBars, ScoreLegend, TrendLine } from "@/components/kid/charts";
import { HowToRead, MasteryMap, MasterySummary, SUBJECT_EMOJI } from "@/components/kid/mastery-panels";
import { skillLabel } from "@/lib/skill-label";
import { LEVEL_INFO, computeMastery, dayKey, percentOf, type ResultRow } from "@/lib/mastery";

type Attempt = { student_name: string; subject: string | null; total_questions: number; correct_count: number; score_pct: number; created_at: string };

export default function ReportPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [skillNames, setSkillNames] = useState<Record<string, string>>({});
  const [student, setStudent] = useState("");
  const [noTable, setNoTable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<{ student_name: string; note: string; created_at: string }[]>([]);
  const [noteText, setNoteText] = useState("");
  const [flagged, setFlagged] = useState<{ id: string; prompt: string }[]>([]);

  useEffect(() => {
    async function load() {
      const { data: a } = await supabase.from("quiz_attempts").select("*").order("created_at", { ascending: false }).limit(3000);
      setAttempts((a || []) as Attempt[]);
      const { data: sk } = await supabase.from("skills").select("skill_id, name");
      setSkillNames(Object.fromEntries((sk || []).map((k: any) => [k.skill_id, k.name])));
      const res = await supabase
        .from("question_results")
        .select("student_name, subject, skill_id, question_id, is_correct, created_at")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (res.error) setNoTable(true);
      else setResults((res.data || []) as ResultRow[]);
      const nt = await supabase.from("learning_notes").select("student_name, note, created_at").order("created_at", { ascending: false }).limit(100);
      if (!nt.error) setNotes((nt.data || []) as typeof notes);
      const fl = await supabase.from("question_flags").select("question_id").limit(200);
      const ids = [...new Set((fl.error ? [] : fl.data || []).map((f: { question_id: string }) => f.question_id))].slice(0, 100);
      if (ids.length > 0) {
        const qs = await supabase.from("questions").select("id, prompt").in("id", ids);
        setFlagged(((qs.data || []) as { id: string; prompt: string }[]));
      }
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <div className="mt-10 p-8 text-center">Menyusun laporan...</div>;

  const students = [...new Set([...attempts.map((x) => x.student_name), ...results.map((x) => x.student_name)])].filter(Boolean);
  const name = student || students[0] || "";
  const myAttempts = attempts.filter((x) => !name || x.student_name === name);
  const myResults = results.filter((x) => !name || x.student_name === name);

  const totalQ = myAttempts.reduce((n, x) => n + x.total_questions, 0);
  const totalOk = myAttempts.reduce((n, x) => n + x.correct_count, 0);
  const masteries = computeMastery(myResults);
  const weak = masteries.filter((m) => m.level === "perlu").sort((a, b) => a.recentAccuracy - b.recentAccuracy);
  const strong = masteries.filter((m) => m.level === "dikuasai");
  const due = masteries.filter((m) => m.dueNow && m.level !== "baru");
  const nm = (id: string) => skillLabel(id, skillNames);

  // Persen per mapel dihitung dari jumlah soal, bukan rata-rata nilai tiap latihan.
  const bySubject = new Map<string, { c: number; t: number; n: number }>();
  myAttempts.forEach((x) => {
    if (!x.subject || x.subject === "ALL") return;
    const v = bySubject.get(x.subject) ?? { c: 0, t: 0, n: 0 };
    v.c += x.correct_count;
    v.t += x.total_questions;
    v.n += 1;
    bySubject.set(x.subject, v);
  });

  // Perkembangan harian (14 hari belajar terakhir): persen benar per hari.
  const perDay = new Map<string, { c: number; t: number }>();
  myAttempts.forEach((x) => {
    const k = dayKey(new Date(x.created_at));
    const v = perDay.get(k) ?? { c: 0, t: 0 };
    v.c += x.correct_count;
    v.t += x.total_questions;
    perDay.set(k, v);
  });
  const dayKeys = [...perDay.keys()].sort().slice(-14);
  const points = dayKeys.map((k) => {
    const v = perDay.get(k)!;
    return { label: new Date(k + "T12:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "numeric" }), pct: percentOf(v.c, v.t), note: v.c + " dari " + v.t + " soal benar" };
  });
  const last8 = [...myAttempts].slice(0, 8).reverse();

  return (
    <div className="mx-auto mt-2 max-w-5xl space-y-8 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">📄 Laporan Perkembangan Belajar</h1>
          <p className="text-muted-foreground">Ringkasan untuk orang tua. Dibuat {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.</p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          {students.length > 1 && (
            <select value={name} onChange={(e) => setStudent(e.target.value)} className="rounded-2xl border bg-card px-3 py-2 text-sm">
              {students.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          )}
          <button onClick={() => window.print()} className="rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground hover:opacity-90">🖨️ Cetak</button>
        </div>
      </div>
      {name && <p className="text-lg font-bold">Nama: {name}</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { l: "Sesi latihan", v: String(myAttempts.length) },
          { l: "Soal dijawab", v: String(totalQ) },
          { l: "Soal benar", v: totalOk + " (" + percentOf(totalOk, totalQ) + "%)" },
          { l: "Materi dikuasai", v: strong.length + " dari " + masteries.length },
        ].map((k) => (
          <div key={k.l} className="rounded-3xl bg-card p-4 text-center shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">{k.l}</p>
            <p className="text-2xl font-bold text-primary">{k.v}</p>
          </div>
        ))}
      </div>

      <section className="rounded-3xl bg-card p-6 shadow-sm">
        <h2 className="text-xl font-bold">📈 Perkembangan per hari belajar</h2>
        <p className="mb-3 text-sm text-muted-foreground">Tiap titik = persen soal benar pada hari itu (semua mapel digabung). Garis putus-putus = target 80%.</p>
        {points.length > 0 ? <TrendLine points={points} /> : <p className="py-6 text-center text-muted-foreground">Belum ada data latihan.</p>}
      </section>

      {last8.length > 0 && (
        <section className="rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="text-xl font-bold">📊 8 latihan terakhir</h2>
          <p className="mb-3 text-sm text-muted-foreground">Persen = soal benar dibagi jumlah soal di latihan itu.</p>
          <ScoreBars items={last8.map((x) => ({ label: new Date(x.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" }), sub: SUBJECT_EMOJI[x.subject ?? ""] ?? "📘", pct: x.score_pct, note: (x.subject ?? "Campuran") + ": " + x.correct_count + " dari " + x.total_questions + " benar" }))} />
          <ScoreLegend />
        </section>
      )}

      <section className="rounded-3xl bg-card p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-bold">📚 Ringkasan per mata pelajaran</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2 pe-3">Mapel</th><th className="pe-3">Latihan</th><th className="pe-3">Soal benar</th><th className="pe-3">Persen benar</th>
                <th className="pe-3">🌟 Dikuasai</th><th className="pe-3">🚀 Berkembang</th><th className="pe-3">💪 Perlu pendalaman</th>
              </tr>
            </thead>
            <tbody>
              {[...bySubject.entries()].map(([subject, v]) => {
                const ms = masteries.filter((m) => m.subject === subject);
                return (
                  <tr key={subject} className="border-b last:border-0">
                    <td className="py-2 pe-3 font-bold">{SUBJECT_EMOJI[subject] ?? "📘"} {subject}</td>
                    <td className="pe-3">{v.n}</td>
                    <td className="pe-3">{v.c} dari {v.t}</td>
                    <td className="pe-3 font-bold">{percentOf(v.c, v.t)}%</td>
                    <td className="pe-3">{ms.filter((m) => m.level === "dikuasai").length}</td>
                    <td className="pe-3">{ms.filter((m) => m.level === "berkembang").length}</td>
                    <td className="pe-3">{ms.filter((m) => m.level === "perlu").length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {noTable ? (
        <p className="rounded-3xl bg-amber-100 p-4 text-amber-800">Rincian per materi belum aktif. Jalankan dulu perintah Supabase (langkah-supabase-aman.sql).</p>
      ) : masteries.length === 0 ? (
        <p className="rounded-3xl bg-card p-6 text-center text-muted-foreground">Rincian per materi muncul setelah latihan berikutnya.</p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-bold">🧭 Penguasaan materi</h2>
            <div className="rounded-3xl bg-card p-5 shadow-sm"><MasterySummary masteries={masteries} /></div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-3xl bg-green-100 p-5 text-green-900">
                <h3 className="font-bold">🌟 Sudah dikuasai</h3>
                <p className="mt-1 text-sm">{strong.length > 0 ? strong.map((m) => nm(m.skillId)).join(", ") : "Belum ada. Terus berlatih."}</p>
              </div>
              <div className="rounded-3xl bg-rose-100 p-5 text-rose-900">
                <h3 className="font-bold">💪 Perlu pendampingan</h3>
                <p className="mt-1 text-sm">
                  {weak.length > 0 ? weak.map((m) => nm(m.skillId) + " (" + m.recentAccuracy + "%)").join(", ") : "Tidak ada saat ini."}
                </p>
              </div>
              <div className="rounded-3xl bg-amber-100 p-5 text-amber-900">
                <h3 className="font-bold">⏰ Jadwal mengulang</h3>
                <p className="mt-1 text-sm">{due.length > 0 ? due.slice(0, 6).map((m) => nm(m.skillId)).join(", ") : "Belum ada yang jatuh tempo."}</p>
              </div>
            </div>
            {weak.length > 0 && (
              <div className="rounded-3xl bg-primary/10 p-5">
                <h3 className="font-bold">👨‍👩‍👧 Saran untuk orang tua</h3>
                <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                  {weak.slice(0, 3).map((m) => (
                    <li key={m.skillId}>
                      <b>{nm(m.skillId)}</b>: ajak berlatih 10 soal, 2-3 kali seminggu, dengan Latihan Pintar. Bacakan penjelasan jawaban yang salah, lalu minta anak menjelaskan kembali.
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-bold">📋 Rincian per mapel</h2>
            <MasteryMap rows={myResults} skillNames={skillNames} />
          </section>
        </>
      )}

      <section className="space-y-3 print:break-inside-avoid">
        <h2 className="text-xl font-bold">📝 Catatan Orang Tua</h2>
        <div className="space-y-2 rounded-3xl bg-card p-5 shadow-sm">
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={3}
            placeholder="Contoh: Hari ini masih bingung perkalian 3. Besok diulang pakai kelereng."
            className="w-full rounded-2xl border bg-background p-3 text-sm print:hidden"
          />
          <button
            type="button"
            disabled={!noteText.trim() || !name}
            onClick={async () => {
              const { error } = await supabase.from("learning_notes").insert({ student_name: name, note: noteText.trim() });
              if (error) {
                alert("Catatan belum bisa disimpan. Jalankan dulu perintah Supabase tahap 11.");
                return;
              }
              setNotes([{ student_name: name, note: noteText.trim(), created_at: new Date().toISOString() }, ...notes]);
              setNoteText("");
            }}
            className="rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground disabled:opacity-50 print:hidden"
          >
            Simpan catatan
          </button>
          {notes.filter((n) => !name || n.student_name === name).slice(0, 8).map((n, i) => (
            <p key={i} className="rounded-2xl bg-muted p-3 text-sm">
              <b>{new Date(n.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}:</b> {n.note}
            </p>
          ))}
        </div>
      </section>

      {flagged.length > 0 && (
        <section className="space-y-3 print:hidden">
          <h2 className="text-xl font-bold">🚩 Soal yang ditandai aneh ({flagged.length})</h2>
          <div className="space-y-2 rounded-3xl bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">Soal ini tidak muncul lagi di latihan dan cetak. Periksa, lalu hapus dari bank soal lewat Supabase kalau memang salah.</p>
            {flagged.map((f) => (
              <p key={f.id} className="rounded-2xl bg-muted p-3 text-sm">{f.prompt}</p>
            ))}
          </div>
        </section>
      )}

      <HowToRead />
      <p className="text-xs text-muted-foreground print:block">
        Tingkat: {Object.values(LEVEL_INFO).map((l: { emoji: string; label: string }) => l.emoji + " " + l.label).join(" • ")}. Laporan ini dihitung otomatis dari jawaban anak dan bukan pengganti penilaian guru.
      </p>
    </div>
  );
}
