"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BookOpen, Loader2 } from "lucide-react";

export default function BankSoalPage() {
  const [allQuestions, setAllQuestions] = useState<any[]>([]);
  const [filteredQuestions, setFilteredQuestions] = useState<any[]>([]);
  const [subjectStats, setSubjectStats] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      // Mengambil SEMUA data (tanpa batas limit) agar hitungan akurat
      const { data, error } = await supabase
        .from("questions")
        .select("id, subject, prompt, answer, skill_id");
      
      if (!error && data) {
        setAllQuestions(data);
        setFilteredQuestions(data);
        
        // Logika Hitung berdasarkan SUBJECT
        const stats: Record<string, number> = {};
        data.forEach(q => {
          const subj = q.subject || "Lainnya";
          stats[subj] = (stats[subj] || 0) + 1;
        });
        
        const statsArray = Object.keys(stats).map(subject => ({
          subject,
          count: stats[subject]
        })).sort((a, b) => b.count - a.count);
        
        setSubjectStats(statsArray);
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  // Fungsi untuk memfilter saat kartu diklik
  const handleFilter = (subject: string) => {
    setSelectedSubject(subject);
    if (subject === "ALL") {
      setFilteredQuestions(allQuestions);
    } else {
      setFilteredQuestions(allQuestions.filter(q => q.subject === subject));
    }
  };

  if (loading) return <div className="p-8 flex justify-center mt-10"><Loader2 className="animate-spin" size={32} /></div>;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 mt-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Bank Soal</h1>
        <p className="text-gray-500 mt-2">Total keseluruhan: <span className="font-bold text-blue-600">{allQuestions.length}</span> soal.</p>
      </div>

      {/* Rekap per Mata Pelajaran (Bisa Diklik) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {/* Tombol Semua */}
        <button 
          onClick={() => handleFilter("ALL")}
          className={`p-4 rounded-xl border shadow-sm flex flex-col items-center justify-center text-center transition-all ${selectedSubject === "ALL" ? "bg-blue-50 border-blue-500" : "bg-white hover:bg-gray-50"}`}
        >
          <BookOpen className="text-blue-500 mb-2" size={24} />
          <p className="text-sm font-bold text-gray-600 uppercase">Semua</p>
          <p className="text-2xl font-bold text-gray-800">{allQuestions.length}</p>
        </button>

        {subjectStats.map((stat, i) => (
          <button 
            key={i} 
            onClick={() => handleFilter(stat.subject)}
            className={`p-4 rounded-xl border shadow-sm flex flex-col items-center justify-center text-center transition-all ${selectedSubject === stat.subject ? "bg-blue-50 border-blue-500" : "bg-white hover:bg-gray-50"}`}
          >
            <BookOpen className={`mb-2 ${selectedSubject === stat.subject ? "text-blue-600" : "text-gray-400"}`} size={24} />
            <p className="text-sm font-bold text-gray-600 uppercase break-words">{stat.subject}</p>
            <p className="text-2xl font-bold text-gray-800">{stat.count}</p>
          </button>
        ))}
      </div>

      {/* Daftar Soal yang sudah difilter */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
          Daftar Soal {selectedSubject !== "ALL" ? `- ${selectedSubject}` : "Semua"} ({filteredQuestions.length} soal)
        </h2>
        <div className="grid gap-4">
          {filteredQuestions.slice(0, 100).map((q, index) => (
            <div key={q.id} className="p-4 border rounded-lg bg-white shadow-sm">
              <div className="flex justify-between items-start">
                <p className="text-xs font-bold text-blue-600 mb-1">{q.subject} | {q.skill_id}</p>
                <span className="text-xs text-gray-400">ID: {q.id.substring(0, 8)}...</span>
              </div>
              <p className="font-medium text-gray-800">{index + 1}. {q.prompt}</p>
              <p className="text-sm text-green-600 font-bold mt-2">Jawaban: {q.answer}</p>
            </div>
          ))}
          {filteredQuestions.length === 0 && (
            <p className="text-center text-gray-500 py-10">Tidak ada soal untuk mata pelajaran ini.</p>
          )}
          {filteredQuestions.length > 100 && (
            <p className="text-center text-gray-500 py-4 text-sm">Menampilkan 100 soal pertama dari total {filteredQuestions.length} soal.</p>
          )}
        </div>
      </div>
    </div>
  );
}
