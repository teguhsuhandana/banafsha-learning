"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function DataSiswaPage() {
  const [totalSoal, setTotalSoal] = useState<number | string>("...");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        // Mengambil semua ID soal (hanya ID agar ringan)
        const { data, error } = await supabase.from("questions").select("id");
        
        if (error) {
          console.error("Gagal mengambil data:", error);
          setTotalSoal("Gagal");
        } else if (data) {
          // Menghitung berapa banyak ID yang didapat
          setTotalSoal(data.length);
        }
      } catch (err) {
        console.error(err);
        setTotalSoal("Error");
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 mt-4">
      <h1 className="text-3xl font-bold">Profil Siswa</h1>

      <div className="flex items-center gap-6 p-6 bg-white border rounded-xl shadow-sm">
        <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-4xl font-bold">
          B
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Banafsha</h2>
          <p className="text-gray-500">Kelas 2 SD - Kurikulum Merdeka</p>
          <p className="text-gray-500 text-sm mt-1">banafsha@sekolah.id</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-white border rounded-xl shadow-sm text-center">
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Total Soal Tersedia</h3>
          <p className="text-4xl font-bold text-blue-600">
            {loading ? "Memuat..." : totalSoal}
          </p>
          <p className="text-sm text-gray-400 mt-2">Soal dari Bank Soal Cloud</p>
        </div>

        <div className="p-6 bg-white border rounded-xl shadow-sm text-center">
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Status Belajar</h3>
          <p className="text-2xl font-bold text-green-600 mt-2">Aktif</p>
          <p className="text-sm text-gray-400 mt-2">Siap untuk latihan harian</p>
        </div>
      </div>
    </div>
  );
}