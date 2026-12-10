"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AlertCircle, CheckCircle2, History } from "lucide-react";

export default function HistoryPage() {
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
      
      setLoading(false);
    }
    fetchHistory();
  }, []);

  if (loading) return <div className="p-8 text-center mt-10">Memuat riwayat...</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto mt-4 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">🏆 Riwayat Belajar</h1>
        <p className="text-muted-foreground mt-1">Pantau skor dan pelajari kembali kesalahan yang pernah dibuat.</p>
      </div>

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
