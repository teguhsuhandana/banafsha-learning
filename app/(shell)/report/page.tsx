"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { FileText, Award, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function ReportPage() {
  const [stats, setStats] = useState<any>({ totalSessions: 0, totalQuestions: 0, avgScore: 0 });
  const [bestSubject, setBestSubject] = useState<any>(null);
  const [worstSubject, setWorstSubject] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function generateReport() {
      const { data: attempts } = await supabase.from("quiz_attempts").select("*");
      
      if (attempts && attempts.length > 0) {
        let totalQ = 0;
        let totalScore = 0;
        const subjectStats: Record<string, { totalScore: number; count: number }> = {};

        attempts.forEach(a => {
          totalQ += a.total_questions;
          totalScore += a.score_pct;

          if (a.subject !== "ALL" && a.subject) {
            if (!subjectStats[a.subject]) subjectStats[a.subject] = { totalScore: 0, count: 0 };
            subjectStats[a.subject].totalScore += a.score_pct;
            subjectStats[a.subject].count += 1;
          }
        });

        setStats({
          totalSessions: attempts.length,
          totalQuestions: totalQ,
          avgScore: Math.round(totalScore / attempts.length)
        });

        // Cari Mapel Terbaik & Terburuk
        const subjectArray = Object.keys(subjectStats).map(subject => ({
          subject,
          avg: Math.round(subjectStats[subject].totalScore / subjectStats[subject].count)
        }));

        if (subjectArray.length > 0) {
          subjectArray.sort((a, b) => b.avg - a.avg);
          setBestSubject(subjectArray[0]);
          setWorstSubject(subjectArray[subjectArray.length - 1]);
        }
      }
      setLoading(false);
    }
    generateReport();
  }, []);

  if (loading) return <div className="p-8 text-center mt-10">Menyusun laporan...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto mt-4 space-y-8">
      <div className="text-center space-y-2 mb-8">
        <h1 className="text-3xl font-bold text-foreground flex items-center justify-center gap-2">
          <FileText className="text-primary" size={32} />
          Laporan Perkembangan Belajar
        </h1>
        <p className="text-muted-foreground">Ringkasan hasil belajar Banafsha secara keseluruhan.</p>
      </div>

      {/* Ringkasan Angka */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card p-6 rounded-3xl border shadow-sm text-center">
          <p className="text-sm text-muted-foreground font-medium mb-1">Total Sesi Latihan</p>
          <p className="text-4xl font-bold text-primary">{stats.totalSessions}</p>
        </div>
        <div className="bg-card p-6 rounded-3xl border shadow-sm text-center">
          <p className="text-sm text-muted-foreground font-medium mb-1">Total Soal Dikerjakan</p>
          <p className="text-4xl font-bold text-green-600">{stats.totalQuestions}</p>
        </div>
        <div className="bg-card p-6 rounded-3xl border shadow-sm text-center">
          <p className="text-sm text-muted-foreground font-medium mb-1">Rata-rata Skor</p>
          <p className="text-4xl font-bold text-amber-500">{stats.avgScore}%</p>
        </div>
      </div>

      {/* Analisis Mapel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mapel Terbaik */}
        {bestSubject && (
          <div className="bg-green-50 border border-green-200 p-6 rounded-3xl flex items-start gap-4">
            <Award className="text-green-600 mt-1" size={32} />
            <div>
              <h3 className="font-bold text-green-800 text-lg">Paling Dikuasai</h3>
              <p className="text-green-700 font-medium text-2xl mt-1">{bestSubject.subject}</p>
              <p className="text-green-600 text-sm mt-1">Dengan rata-rata nilai {bestSubject.avg}%. Pertahankan!</p>
            </div>
          </div>
        )}

        {/* Mapel Terburuk */}
        {worstSubject && worstSubject.avg < 80 && (
          <div className="bg-red-50 border border-red-200 p-6 rounded-3xl flex items-start gap-4">
            <AlertTriangle className="text-red-600 mt-1" size={32} />
            <div>
              <h3 className="font-bold text-red-800 text-lg">Perlu Bimbingan Ekstra</h3>
              <p className="text-red-700 font-medium text-2xl mt-1">{worstSubject.subject}</p>
              <p className="text-red-600 text-sm mt-1">Rata-rata nilai {worstSubject.avg}%. Ayo ajak anak belajar lagi.</p>
            </div>
          </div>
        )}
      </div>

      {/* Kesimpulan Otomatis */}
      <div className="bg-primary/10 border border-primary/40 p-6 rounded-3xl flex items-start gap-4 mt-8">
        <CheckCircle2 className="text-primary mt-1" size={24} />
        <div>
          <h3 className="font-bold text-primary text-lg">Kesimpulan</h3>
          <p className="text-primary mt-2 leading-relaxed">
            {stats.totalSessions === 0 ? "Belum ada data latihan yang cukup untuk memberikan kesimpulan." : 
             worstSubject && worstSubject.avg < 80 ? 
             `Secara umum, Banafsha sudah menunjukkan kemajuan yang baik. Namun, disarankan untuk memberikan pendampingan lebih pada mata pelajaran ${worstSubject.subject} agar pemahamannya semakin merata.` : 
             "Luar biasa! Banafsha menunjukkan penguasaan yang sangat baik di hampir semua mata pelajaran. Berikan apresiasi agar semangat belajarnya terus terjaga."}
          </p>
        </div>
      </div>
    </div>
  );
}
