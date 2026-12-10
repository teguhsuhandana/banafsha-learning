"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function PrintPage() {
  const [subject, setSubject] = useState("Matematika");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const subjects = ["Matematika", "Bahasa Indonesia", "English", "IPAS", "Pendidikan Pancasila", "Seni & Budaya"];

  const generateSheet = async () => {
    setLoading(true);
    // Mengambil soal acak dari Supabase
    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .ilike("subject", `%${subject}%`)
      .is("audio", null) // Hanya soal teks
      .limit(100);

    if (!error && data) {
      const shuffled = [...data].sort(() => Math.random() - 0.5);
      setQuestions(shuffled.slice(0, count));
    }
    setLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 max-w-4xl mx-auto mt-8">
      {/* PANEL PENGATURAN (Disembunyikan saat dicetak) */}
      <div className="print:hidden space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Generator Lembar Cetak</h1>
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
          <div className="space-y-6">
            {questions.map((q, i) => (
              <div key={i} className="break-inside-avoid">
                <p className="font-medium text-lg mb-2">{i + 1}. {q.prompt}</p>
                <div className="grid grid-cols-2 gap-2 pl-6">
                  {(q.options_json || []).map((opt: string, j: number) => (
                    <div key={j}>{String.fromCharCode(65 + j)}. {opt}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
