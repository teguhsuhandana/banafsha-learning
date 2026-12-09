"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function LatihanSetup() {
  const router = useRouter();
  const [studentName, setStudentName] = useState("Banafsha");
  const [subject, setSubject] = useState("Matematika");
  const [questionCount, setQuestionCount] = useState("10");
  const [loading, setLoading] = useState(false);

  function handleStart() {
    setLoading(true);
    // Pindah ke halaman kuis dengan membawa parameter
    router.push(`/analytics/quiz?subject=${subject}&count=${questionCount}&student=${studentName}`);
  }

  return (
    <div className="p-8 max-w-4xl mx-auto mt-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Latihan Interaktif</h1>
        <p className="text-gray-500 mt-1">Pilih materi, atur jumlah soal, lalu jawab langsung di aplikasi.</p>
      </div>

      <div className="bg-white border rounded-xl p-6 shadow-sm space-y-6">
        <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm font-medium border border-blue-100">
          Jawaban benar dan penjelasan akan ditampilkan setelah Anda menjawab setiap soal.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nama Siswa */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Nama Siswa</label>
            <input 
              type="text" 
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Masukkan nama siswa"
            />
          </div>

          {/* Mata Pelajaran */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Mata Pelajaran</label>
            <select 
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            >
              <option value="Matematika">Matematika</option>
              <option value="Bahasa Indonesia">Bahasa Indonesia</option>
              <option value="English">Bahasa Inggris</option>
              <option value="IPAS">IPAS (Sains)</option>
              <option value="Pendidikan Pancasila">Pendidikan Pancasila</option>
              <option value="Seni & Budaya">Seni & Budaya</option>
            </select>
          </div>

          {/* Jumlah Soal */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Jumlah Soal</label>
            <select 
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            >
              <option value="5">5 Soal</option>
              <option value="10">10 Soal</option>
              <option value="20">20 Soal</option>
              <option value="50">50 Soal</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t">
          <button 
            onClick={handleStart}
            disabled={loading}
            className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 w-full md:w-auto"
          >
            {loading ? "Memuat..." : "▶ Buat Latihan"}
          </button>
        </div>
      </div>
    </div>
  );
}
