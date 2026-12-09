"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function GeneratorPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(true);
  
  const [subject, setSubject] = useState("");
  const [skillCode, setSkillCode] = useState("");
  const [difficulty, setDifficulty] = useState("Mudah");
  const [count, setCount] = useState(10);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // 1. AMBIL DAFTAR INDIKATOR DARI SUPABASE SECARA OTOMATIS
  useEffect(() => {
    async function fetchSkills() {
      // Mengambil semua data dari tabel 'skills'
      const { data, error } = await supabase.from("skills").select("*").order("subject", { ascending: true });
      
      if (!error && data && data.length > 0) {
        setSkills(data);
        // Set otomatis mapel pertama yang ditemukan
        setSubject(data[0].subject);
        // Set otomatis indikator pertama yang ditemukan
        const firstSkill = data.find(s => s.subject === data[0].subject);
        if (firstSkill) setSkillCode(firstSkill.skill_id);
      }
      setLoadingSkills(false);
    }
    fetchSkills();
  }, []);

  // 2. MESIN VALIDASI KETAT (ANTI-NGACO)
  const validateQuestion = (q: any) => {
    if (!q.prompt || q.prompt.trim().length < 10) return false;
    if (q.prompt.includes("[DIAGRAM]") || q.prompt.includes("Pilihan lain")) return false;
    if (!q.answer || q.answer.trim() === "") return false;
    
    // Cek Duplikasi Opsi (misal A. 10 dan B. 10)
    const opts = q.options_json || [];
    if (opts.length > 0) {
      const uniqueOpts = new Set(opts.map((o: string) => o.toLowerCase().trim()));
      if (uniqueOpts.size !== opts.length) return false;
      
      // Cek apakah jawaban benar-benar ada di dalam opsi
      if (!opts.some((o: string) => o.toLowerCase().trim() === q.answer.toLowerCase().trim())) return false;
    }
    return true;
  };

  // 3. PROSES GENERATOR
  const generateQuestions = async () => {
    setIsGenerating(true);
    setLogs([]);
    setLogs(prev => [...prev, "⏳ Memulai proses generator..."]);
    setLogs(prev => [...prev, `🎯 Target: ${count} soal untuk ${skillCode} (${difficulty})`]);

    // Ambil soal dari database berdasarkan Indikator
    const { data: existing, error } = await supabase
      .from("questions")
      .select("*")
      .eq("skill_id", skillCode)
      .limit(200);

    if (error || !existing) {
      setLogs(prev => [...prev, "❌ Gagal mengambil data dari database."]);
      setIsGenerating(false);
      return;
    }

    setLogs(prev => [...prev, `📚 Menemukan ${existing.length} soal mentah di database untuk indikator ${skillCode}.`]);

    // Saring dengan validator ketat
    const validQuestions = existing.filter(validateQuestion);
    const rejectedCount = existing.length - validQuestions.length;
    
    setLogs(prev => [...prev, `🗑️ Membuang ${rejectedCount} soal yang ambigu, duplikat, atau tidak valid.`]);
    setLogs(prev => [...prev, `✅ Lolos validasi: ${validQuestions.length} soal.`]);

    if (validQuestions.length === 0) {
      setLogs(prev => [...prev, "⚠️ Tidak ada soal valid untuk kriteria ini. Silakan cek database Anda."]);
      setIsGenerating(false);
      return;
    }

    setLogs(prev => [...prev, `🚀 Siap! Silakan buka menu "Latihan Interaktif" dan pilih mapel ${subject}.`]);
    setIsGenerating(false);
  };

  // Daftar Mapel Unik (diambil dari database)
  const uniqueSubjects = [...new Set(skills.map((s) => s.subject))];
  // Daftar Indikator berdasarkan Mapel yang dipilih
  const filteredSkills = skills.filter((s) => s.subject === subject);

  if (loadingSkills) return <div className="p-8 text-center mt-10">Memuat data indikator dari database...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto mt-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Generator Soal Cerdas</h1>
        <p className="text-gray-500 mt-1">Buat soal baru dengan indikator yang ketat dan bebas dari soal ngaco.</p>
      </div>

      <div className="bg-white border rounded-xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pilih Mapel Otomatis dari Database */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Mata Pelajaran (Dari Database)</label>
            <select 
              value={subject} 
              onChange={(e) => {
                setSubject(e.target.value);
                // Reset indikator ke yang pertama saat mapel berubah
                const firstSkill = skills.find(s => s.subject === e.target.value);
                if (firstSkill) setSkillCode(firstSkill.skill_id);
              }} 
              className="w-full p-3 border rounded-lg bg-white"
            >
              {uniqueSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Pilih Indikator Otomatis dari Database */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Keterampilan / Indikator</label>
            <select 
              value={skillCode} 
              onChange={(e) => setSkillCode(e.target.value)} 
              className="w-full p-3 border rounded-lg bg-white"
            >
              {filteredSkills.map((s) => (
                <option key={s.skill_id} value={s.skill_id}>{s.skill_id} - {s.name}</option>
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
          {isGenerating ? "⏳ Sedang Memproses..." : "✨ Generate & Uji Validasi"}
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
