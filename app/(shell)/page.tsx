"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { BookOpen, Target, Trophy, Users } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState({ questions: 0, skills: 0, attempts: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      // Ambil total soal
      const { count: qCount } = await supabase.from("questions").select("*", { count: "exact", head: true });
      // Ambil total keterampilan
      const { count: sCount } = await supabase.from("skills").select("*", { count: "exact", head: true });
      // Ambil total riwayat kuis
      const { count: aCount } = await supabase.from("quiz_attempts").select("*", { count: "exact", head: true });

      setStats({
        questions: qCount || 0,
        skills: sCount || 0,
        attempts: aCount || 0,
      });
      setLoading(false);
    }
    fetchStats();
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
          <Link href="/print" className="p-4 border rounded-lg hover:border-amber-500 hover:bg-amber-50 transition group">
            <h3 className="font-bold text-gray-800 group-hover:text-amber-600">Cetak Lembar Soal &rarr;</h3>
            <p className="text-sm text-gray-500 mt-1">Buat soal untuk latihan di kertas.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
