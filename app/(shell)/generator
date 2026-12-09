"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// DAFTAR KETERAMPILAN & INDIKATOR (Sesuai Kurikulum Merdeka)
const SKILLS = [
  { code: "MTH-01", subject: "Matematika", name: "Membilang & Menulis Bilangan 0-100" },
  { code: "MTH-02", subject: "Matematika", name: "Nilai Tempat Puluhan & Satuan" },
  { code: "MTH-04", subject: "Matematika", name: "Penjumlahan & Pengurangan" },
  { code: "IND-01", subject: "Bahasa Indonesia", name: "Membaca & Kosakata" },
  { code: "IND-02", subject: "Bahasa Indonesia", name: "Tanda Baca & Ejaan" },
  { code: "ENG-01", subject: "English", name: "Colors & Numbers" },
  { code: "IPAS-01", subject: "IPAS", name: "Siklus Hidup Hewan" },
  { code: "PPK-01", subject: "Pendidikan Pancasila", name: "Simbol Sila Pancasila" },
];

export default function GeneratorPage() {
  const router = useRouter();
  const [subject, setSubject] = useState("Matematika");
  const [skillCode, setSkillCode] = useState("MTH-01");
  const [difficulty, setDifficulty] = useState("Mudah");
  const [count, setCount] = useState(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // Mesin Validasi Ketat (Anti-Ngaco)
  const validateQuestion = (q: any) => {
    if (!q.prompt || q.prompt.length < 10) return false;
    if (q.prompt.includes("[DIAGRAM]") || q.prompt.includes("Pilihan lain")) return false;
    if (!q.answer) return false;
    
    // Cek Duplikasi Opsi
    const opts = q.options_json || [];
    const uniqueOpts = new Set(opts.map((o: string) => o.toLowerCase()));
    if (uniqueOpts.size !== opts.length) return false;
    
    // Cek apakah jawaban ada di opsi
    if (!opts.some((o: string) => o.toLowerCase() === q.answer.toLowerCase())) return false;
    
    return true;
  };

  // Simulasi Generator (Di masa depan bisa diganti dengan Gemini AI API)
  const generateQuestions = async () => {
    setIsGenerating(true);
    setLogs(prev => [...prev, "⏳ Memulai proses generator..."]);
    setLogs(prev => [...prev, `🎯 Target: ${count} soal untuk ${skillCode} (${difficulty})`]);

    // 1. Ambil soal yang sudah ada sebagai referensi
    const { data: existing, error } = await supabase
      .from("questions")
      .select("*")
      .eq("skill_id", skillCode)
      .limit(100);

    if (error || !existing) {
      setLogs(prev => [...prev, "❌ Gagal mengambil database."]);
      setIsGenerating(false);
      return;
    }

    // 2. Filter ketat
    const validQuestions = existing.filter(validateQuestion);
    setLogs(prev => [...prev, `🔍 Menyaring soal... Ditemukan ${validQuestions.length} soal valid dari ${existing.length} total.`]);

    if (validQuestions.length === 0) {
      setLogs(prev => [...prev, "⚠️ Tidak ada soal valid untuk kriteria ini di database."]);
      setIsGenerating(false);
      return;
    }

    // 3. Simulasi Upload ke Supabase
    setLogs(prev => [...prev, `✅ ${validQuestions.length} soal siap digunakan untuk latihan.`]);
    setLogs(prev => [...prev, "🚀 Selesai! Silakan cek di menu Latihan Interaktif."]);
    setIsGenerating(false);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto mt-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Generator Soal Cerdas</h1>
        <p className="text-gray-500 mt-1">Buat soal baru dengan indikator yang ketat dan bebas dari soal ngaco.</p>
      </div>

      <div className="bg-white border rounded-xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pilih Mapel */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Mata Pelajaran</label>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
              {Array.from(new Set(SKILLS.map(s => s.subject))).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Pilih Indikator (Kode Keterampilan) */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Keterampilan / Indikator</label>
            <select value={skillCode} onChange={(e) => setSkillCode(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
              {SKILLS.filter(s => s.subject === subject).map(s => (
                <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
              ))}
            </select>
          </div>

          {/* Tingkat Kesulitan */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Tingkat Kesulitan</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
              <option value="Mudah">Mudah (Dasar)</option>
              <option value="Sedang">Sedang (Menengah)</option>
              <option value="HOTS">HOTS (Penalaran)</option>
            </select>
          </div>

          {/* Jumlah Soal */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Target Jumlah Soal</label>
            <input type="number" value={count} onChange={(e) => setCount(parseInt(e.target.value))} className="w-full p-3 border rounded-lg" />
          </div>
        </div>

        <button onClick={generateQuestions} disabled={isGenerating} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50">
          {isGenerating ? "⏳ Sedang Memproses..." : "✨ Generate Soal Valid"}
        </button>
      </div>

      {/* Log Terminal */}
      {logs.length > 0 && (
        <div className="bg-gray-900 text-green-400 p-6 rounded-xl font-mono text-sm space-y-2 shadow-lg">
          <h3 className="text-white font-bold mb-4 border-b border-gray-700 pb-2">Terminal Log</h3>
          {logs.map((log, i) => <p key={i}>&gt; {log}</p>)}
        </div>
      )}
    </div>
  );
}
