"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BookOpen, Loader2 } from "lucide-react";

export default function BankSoalPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [subjectStats, setSubjectStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      // Ambil data dengan kolom yang diperlukan saja agar ringan
      const { data, error } = await supabase
        .from("questions")
        .select("id, subject, prompt, answer, skill_id")
        .limit(3000); // Ambil lebih banyak untuk hitungan akurat
      
      if (!error && data) {
        setQuestions(data);
        
        // --- LOGIKA BARU: Hitung berdasarkan SUBJECT (Mata Pelajaran) ---
        const stats: Record<string, number> = {};
        data.forEach(q => {
          // Jika subject kosong, beri label "Lainnya"
          const subj = q.subject || "Lainnya";
          stats[subj] = (stats[subj] || 0) + 1;
        });
        
        const statsArray = Object.keys(stats).map(subject => ({
          subject,
          count: stats[subject]
        })).sort((a, b) => b.count - a.count); // Urutkan dari yang terbanyak
        
        setSubjectStats(statsArray);
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  if (loading) return <div className="p-8 flex justify-center mt-10"><Loader2 className="animate-spin" size={32} /></div>;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 mt-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Bank Soal</h1>
        <p className="text-gray-500 mt-2">Total keseluruhan: <span className="font-bold text-blue-600">{questions.length}</span> soal.</p>
      </div>

      {/* Rekap per Mata Pelajaran (SUBJECT) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {subjectStats.map((stat, i) => (
          <div key={i} className="bg-white p-4 rounded-xl border shadow-sm flex flex-col items-center justify-center text-center">
            <BookOpen className="text-blue-500 mb-2" size={24} />
            <p className="text-sm font-bold text-gray-600 uppercase break-words">{stat.subject}</p>
            <p className="text-2xl font-bold text-gray-800">{stat.count}</p>
          </div>
        ))}
      </div>

      {/* Daftar Soal (100 Pertama) */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Daftar Soal (100 Pertama)</h2>
        <div className="grid gap-4">
          {questions.slice(0, 100).map((q, index) => (
            <div key={q.id} className="p-4 border rounded-lg bg-white shadow-sm">
              <div className="flex justify-between items-start">
                <p className="text-xs font-bold text-blue-600 mb-1">{q.subject} | {q.skill_id}</p>
                <span className="text-xs text-gray-400">ID: {q.id.substring(0, 8)}...</span>
              </div>
              <p className="font-medium text-gray-800">{index + 1}. {q.prompt}</p>
              <p className="text-sm text-green-600 font-bold mt-2">Jawaban: {q.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
