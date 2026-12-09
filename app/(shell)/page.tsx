"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { BookOpen, Target, Trophy, TrendingUp, CheckCircle2, AlertCircle } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState({ questions: 0, skills: 0, attempts: 0 });
  const [recentScores, setRecentScores] = useState<any[]>([]);
  const [mastery, setMastery] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      // 1. Ambil total statistik
      const { count: qCount } = await supabase.from("questions").select("*", { count: "exact", head: true });
      const { count: sCount } = await supabase.from("skills").select("*", { count: "exact", head: true });
      const { count: aCount } = await supabase.from("quiz_attempts").select("*", { count: "exact", head: true });

      setStats({
        questions: qCount || 0,
        skills: sCount || 0,
        attempts: aCount || 0,
      });

      // 2. Ambil 5 nilai terakhir untuk grafik
      const { data: scores } = await supabase
        .from("quiz_attempts")
        .select("score_pct, subject, created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      
      if (scores) setRecentScores(scores.reverse());

      // 3. Analisis Indikator Pemahaman (Mastery Map)
      // Ambil semua riwayat, lalu kelompokkan berdasarkan mapel
      const { data: allAttempts } = await supabase
        .from("quiz_attempts")
        .select("subject, score_pct");

      if (allAttempts) {
        const subjectMap: Record<string, { totalScore: number; count: number }> = {};
        
        allAttempts.forEach(attempt => {
          // Abaikan yang subjectnya 'ALL' (campuran)
          if (attempt.subject === "ALL" || !attempt.subject) return;
          
          if (!subjectMap[attempt.subject]) {
            subjectMap[attempt.subject] = { totalScore: 0, count: 0 };
          }
          subjectMap[attempt.subject].totalScore += attempt.score_pct;
          subjectMap[attempt.subject].count += 1;
        });

        const masteryArray = Object.keys(subjectMap).map(subject => {
          const avg = Math.round(subjectMap[subject].totalScore / subjectMap[subject].count);
          let status = "Perlu Penguatan";
          let color = "text-red-600";
          let bg = "bg-red-50";

          if (avg >= 85) {
            status = "Dikuasai";
            color = "text-green-600";
            bg = "bg-green-50";
          } else if (avg >= 70) {
            status = "Berkembang";
            color = "text-amber-600";
            bg = "bg-amber-50";
          }

          return { subject, avg, status, color, bg, sessions: subjectMap[subject].count };
        });

        // Urutkan dari yang nilainya paling rendah (butuh perhatian)
        setMastery(masteryArray.sort((a, b) => a.avg - b.avg));
      }

      setLoading(false);
    }
    fetchData();
  }, []);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 mt-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Selamat datang, Banafsha! 👋</h1>
        <p className="text-gray-500 mt-2">Ini adalah pusat pembelajaranmu. Pantau terus perkembanganmu di sini.</p>
      </div>

      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border shadow-sm flex items-center gap-4">
          <div className="bg-blue-100 p-3 rounded-lg text-blue-600"><BookOpen size={24} /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Soal</p>
            <p className="text-2xl font-bold text-gray-800">{loading ? "..." : stats.questions}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border shadow-sm flex items-center gap-4">
          <div className="bg-green-100 p-3 rounded-lg text-green-600"><Target size={24} /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Keterampilan</p>
            <p className="text-2xl font-bold text-gray-800">{loading ? "..." : stats.skills}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border shadow-sm flex items-center gap-4">
          <div className="bg-amber-100 p-3 rounded-lg text-amber-600"><Trophy size={24} /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Sesi Latihan</p>
            <p className="text-2xl font-bold text-gray-800">{loading ? "..." : stats.attempts}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grafik Perkembangan */}
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-blue-600" size={24} />
            <h2 className="text-xl font-bold text-gray-800">Grafik 5 Latihan Terakhir</h2>
          </div>
          
          {recentScores.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Belum ada data latihan.</p>
          ) : (
            <div className="flex items-end justify-between gap-2 h-56 pt-8 pb-2 px-2">
              {recentScores.map((s, i) => (
                <div key={i} className="flex-1 flex flex-col items-center h-full justify-end gap-2 group relative">
                  <div className="absolute -top-8 bg-gray-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10">{s.score_pct}%</div>
                  <div className="w-full max-w-[50px] bg-gray-100 rounded-t-md relative flex flex-col justify-end h-full">
                    <div 
                      className={`w-full rounded-t-md transition-all duration-1000 ${s.score_pct >= 80 ? 'bg-green-500' : s.score_pct >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ height: `${Math.max(s.score_pct, 5)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs font-bold text-gray-700">{s.score_pct}%</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Indikator Pemahaman */}
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Target className="text-green-600" size={24} />
            <h2 className="text-xl font-bold text-gray-800">Peta Pemahaman Mapel</h2>
          </div>
          
          {loading ? (
            <p className="text-center text-gray-500 py-8">Menganalisis data...</p>
          ) : mastery.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Belum ada cukup data untuk analisis.</p>
          ) : (
            <div className="space-y-3">
              {mastery.map((item, i) => (
                <div key={i} className={`p-4 rounded-lg border flex items-center justify-between ${item.bg}`}>
                  <div>
                    <p className="font-bold text-gray-800">{item.subject}</p>
                    <p className="text-xs text-gray-500">{item.sessions} sesi latihan</p>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <span className="text-lg font-bold text-gray-700">{item.avg}%</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded bg-white ${item.color} flex items-center gap-1`}>
                      {item.status === "Dikuasai" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Menu Cepat */}
      <div className="bg-white p-6 rounded-xl border shadow-sm">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Mulai Belajar</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/analytics" className="p-4 border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition group">
            <h3 className="font-bold text-gray-800 group-hover:text-blue-600">Latihan Interaktif &rarr;</h3>
            <p className="text-sm text-gray-500 mt-1">Kerjakan soal pilihan ganda.</p>
          </Link>
          <Link href="/skills" className="p-4 border rounded-lg hover:border-green-500 hover:bg-green-50 transition group">
            <h3 className="font-bold text-gray-800 group-hover:text-green-600">Katalog Keterampilan &rarr;</h3>
            <p className="text-sm text-gray-500 mt-1">Pilih topik berdasarkan mapel.</p>
          </Link>
          <Link href="/print" className="p-4 rounded-lg border hover:border-amber-500 hover:bg-amber-50 transition group">
            <h3 className="font-bold text-gray-800 group-hover:text-amber-600">Cetak Lembar Soal &rarr;</h3>
            <p className="text-sm text-gray-500 mt-1">Buat soal untuk latihan di kertas.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
