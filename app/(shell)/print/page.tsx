"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { VerticalSum } from "@/components/kid/question-media";
import { parseVertical } from "@/lib/vertical";
import { dedupeByPrompt, isBeyondBook, isGoodQuestion, parseOptions, pickFresh } from "@/lib/question-pool";

export default function PrintPage() {
  const [subject, setSubject] = useState("Matematika");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const subjects = ["Matematika", "Bahasa Indonesia", "English", "IPAS", "Pendidikan Pancasila", "Seni & Budaya"];

  const [enrich, setEnrich] = useState(false);

  const generateSheet = async () => {
    setLoading(true);
    // Ambil SEMUA soal mapel ini, buang yang rusak/kembar/butuh gambar atau suara, lalu pilih beragam.
    const all: any[] = [];
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await supabase.from("questions").select("*").eq("subject", subject).range(from, from + 999);
      if (error || !data) break;
      all.push(...data);
      if (data.length < 1000) break;
    }
    let pool = dedupeByPrompt(all.filter((q) => !q.audio && !q.visual && isGoodQuestion(q)));
    if (subject === "Matematika" && !enrich) {
      const inBook = pool.filter((q) => !isBeyondBook(q));
      if (inBook.length > 0) pool = inBook;
    }
    const flagRes = await supabase.from("question_flags").select("question_id").limit(5000);
    const flagged = new Set<string>((flagRes.error ? [] : flagRes.data || []).map((f: { question_id: string }) => f.question_id));
    const clean = pool.filter((q) => !flagged.has(q.id));
    if (clean.length > 0) pool = clean;
    const { picked } = pickFresh(pool, count, []);
    setQuestions(picked.map((q) => ({ ...q, options_json: parseOptions(q.options_json) })));
    setLoading(false);
  };

  const [withKey, setWithKey] = useState(true);
  const handlePrint = () => {
    window.print();
  };

  const items = questions.map((q) => ({ q, v: subject === "Matematika" ? parseVertical(String(q.prompt)) : null }));
  let counter = 0;
  const sumsPlus = items.filter((x) => x.v && x.v.op === "+").map((x) => ({ ...x, no: ++counter }));
  const sumsMinus = items.filter((x) => x.v && x.v.op === "-").map((x) => ({ ...x, no: ++counter }));
  const rest = items.filter((x) => !x.v).map((x) => ({ ...x, no: ++counter }));
  const answerKey = [
    ...sumsPlus.concat(sumsMinus).map((x) => ({ no: x.no, text: String(x.v!.op === "+" ? x.v!.a + x.v!.b : x.v!.a - x.v!.b) })),
    ...rest.map((x) => {
      const idx = (x.q.options_json || []).indexOf(x.q.answer);
      return { no: x.no, text: idx >= 0 ? String.fromCharCode(65 + idx) + ". " + x.q.answer : String(x.q.answer) };
    }),
  ].sort((p, q) => p.no - q.no);

  return (
    <div className="p-8 max-w-4xl mx-auto mt-8">
      {/* PANEL PENGATURAN (Disembunyikan saat dicetak) */}
      <div className="print:hidden space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">🖨️ Cetak Lembar Soal</h1>
          <p className="text-muted-foreground mt-1">Buat lembar soal untuk dicetak atau disimpan sebagai PDF.</p>
        </div>

        <div className="bg-card border rounded-3xl p-6 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-foreground">Mata Pelajaran</label>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full p-3 border rounded-2xl bg-card">
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-foreground">Jumlah Soal</label>
              <input type="number" value={count} onChange={(e) => setCount(parseInt(e.target.value))} className="w-full p-3 border rounded-2xl" />
            </div>
          </div>
          {subject === "Matematika" && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={enrich} onChange={(e) => setEnrich(e.target.checked)} className="size-4" />
              Termasuk soal pengayaan (di luar buku Kelas 2, misalnya ratusan dan tambah/kurang sampai 100)
            </label>
          )}
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={withKey} onChange={(e) => setWithKey(e.target.checked)} className="size-4" />
            Sertakan kunci jawaban di halaman terakhir
          </label>
          <div className="flex gap-4">
            <button onClick={generateSheet} disabled={loading} className="bg-primary text-primary-foreground text-white px-6 py-3 rounded-2xl font-bold hover:opacity-90">
              {loading ? "Memuat Soal..." : "📝 Siapkan Lembar Soal"}
            </button>
            {questions.length > 0 && (
              <button onClick={handlePrint} className="bg-green-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-green-700">
                🖨️ Cetak / Simpan PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {/* AREA CETAK (Hanya ini yang muncul saat dicetak) */}
      {questions.length > 0 && (
        <div className="mt-12 print:mt-0 bg-card p-8 border rounded-3xl print:border-0 print:p-0">
          {/* Header Lembar Soal */}
          <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-end">
            <div>
              <h2 className="text-2xl font-bold uppercase">Lembar Latihan — BANAFSHA</h2>
              <p className="text-lg font-semibold">Mata Pelajaran: {subject}</p>
            </div>
            <div className="text-right">
              <p>Nama: _______________________</p>
              <p>Tanggal: ____________________</p>
              <p>Nilai: _______</p>
            </div>
          </div>

          {/* Daftar Soal */}
          <div className="space-y-8">
            {sumsPlus.length > 0 && (
              <div className="break-inside-avoid">
                <p className="mb-4 text-lg font-bold">Matematika Pertambahan</p>
                <div className="grid grid-cols-3 gap-x-6 gap-y-10 sm:grid-cols-4">
                  {sumsPlus.map((x) => (
                    <div key={x.no}>
                      <p className="mb-1 text-sm">{x.no}.</p>
                      <VerticalSum a={x.v!.a} b={x.v!.b} op={x.v!.op} className="text-3xl" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {sumsMinus.length > 0 && (
              <div className="break-inside-avoid">
                <p className="mb-4 text-lg font-bold">Matematika Pengurangan</p>
                <div className="grid grid-cols-3 gap-x-6 gap-y-10 sm:grid-cols-4">
                  {sumsMinus.map((x) => (
                    <div key={x.no}>
                      <p className="mb-1 text-sm">{x.no}.</p>
                      <VerticalSum a={x.v!.a} b={x.v!.b} op={x.v!.op} className="text-3xl" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {rest.map((x) => (
              <div key={x.no} className="break-inside-avoid">
                <p className="font-medium text-lg mb-2">{x.no}. {x.q.prompt}</p>
                <div className="grid grid-cols-2 gap-2 pl-6">
                  {(x.q.options_json || []).map((opt: string, j: number) => (
                    <div key={j}>{String.fromCharCode(65 + j)}. {opt}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {withKey && (
            <div className="mt-10 break-before-page">
              <h3 className="mb-3 text-xl font-bold">Kunci Jawaban</h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                {answerKey.map((k) => (
                  <p key={k.no}>{k.no}. {k.text}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
