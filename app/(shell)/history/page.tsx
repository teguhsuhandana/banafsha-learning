"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function HistoryPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      const { data, error } = await supabase
        .from("quiz_attempts")
        .select("*")
        .order("created_at", { ascending: false });
        
      if (!error && data) {
        setHistory(data);
      }
      setLoading(false);
    }
    fetchHistory();
  }, []);

  if (loading) return <div className="p-8 text-center mt-10">Memuat riwayat...</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto mt-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Riwayat Belajar</h1>
        <p className="text-gray-500 mt-1">Daftar hasil latihan yang pernah dikerjakan.</p>
      </div>

      <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="p-4 font-semibold text-gray-600">Tanggal</th>
              <th className="p-4 font-semibold text-gray-600">Siswa</th>
              <th className="p-4 font-semibold text-gray-600">Mapel</th>
              <th className="p-4 font-semibold text-gray-600">Skor</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-4 text-center text-gray-500">Belum ada riwayat. Ayo kerjakan latihan!</td>
              </tr>
            ) : (
              history.map((h, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="p-4 text-gray-700">{new Date(h.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                  <td className="p-4 font-medium text-gray-900">{h.student_name}</td>
                  <td className="p-4 text-gray-700">{h.subject}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${h.score_pct >= 80 ? 'bg-green-100 text-green-700' : (h.score_pct >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700')}`}>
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
  );
}
