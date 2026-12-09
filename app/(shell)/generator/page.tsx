"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Sparkles, Loader2 } from "lucide-react";

export default function GeneratorPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(true);
  
  const [subject, setSubject] = useState("");
  const [skillCode, setSkillCode] = useState("");
  const [difficulty, setDifficulty] = useState("Mudah");
  const [count, setCount] = useState(10); // Default 10 soal
  const [materialText, setMaterialText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    async function fetchSkills() {
      const { data } = await supabase.from("skills").select("*").order("subject", { ascending: true });
      if (data && data.length > 0) {
        setSkills(data);
        setSubject(data[0].subject);
        setSkillCode(data[0].skill_id);
      }
      setLoadingSkills(false);
    }
    fetchSkills();
  }, []);

  const generateWithAI = async () => {
    if (!materialText.trim()) {
      alert("Masukkan materi teks terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setLogs(["⏳ Menghubungi Gemini AI..."]);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      setLogs(["❌ API Key Gemini belum diatur di Vercel."]);
      setIsGenerating(false);
      return;
    }

    // PROMPT DIPERBARUI: AI membuat soal berdasarkan materi & jumlah yang diminta
    const prompt = `Anda adalah guru SD kelas 2. Buatkan ${count} soal pilihan ganda (MCQ) tentang "${subject}" 
    berdasarkan materi berikut: "${materialText}".
    Tingkat kesulitan: ${difficulty}.
    
    Keluarkan HANYA format JSON array seperti ini (tanpa teks lain):
    [{"q_type":"MCQ","difficulty":"${difficulty}","prompt":"...","options":["A","B","C","D"],"answer":"...","explain":"..."}]`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Gagal menghubungi Gemini");

      const aiText = data.candidates[0].content.parts[0].text;
      const jsonMatch = aiText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("Format dari AI tidak valid.");
      
      const generatedQuestions = JSON.parse(jsonMatch[0]);
      setLogs(prev => [...prev, `✅ AI berhasil membuat ${generatedQuestions.length} soal.`]);
      setLogs(prev => [...prev, `⏳ Menyimpan ke database...`]);

      const payload = generatedQuestions.map((q: any, i: number) => ({
        id: `AI-${Date.now()}-${i}`,
        skill_id: skillCode || "GEN-AI", // Jika indikator kosong, pakai kode default
        subject: subject,
        q_type: "MCQ",
        difficulty: q.difficulty || difficulty,
        prompt: q.prompt,
        options_json: q.options,
        answer: q.answer,
        explain: q.explain
      }));

      const { error } = await supabase.from("questions").insert(payload);
      if (error) throw error;

      setLogs(prev => [...prev, `🎉 SUKSES! ${payload.length} soal baru telah ditambahkan.`]);
      setMaterialText("");
    } catch (error: any) {
      setLogs(prev => [...prev, `❌ Error: ${error.message}`]);
    } finally {
      setIsGenerating(false);
    }
  };

  const uniqueSubjects = [...new Set(skills.map((s) => s.subject))];
  const filteredSkills = skills.filter((s) => s.subject === subject);

  if (loadingSkills) return <div className="p-8 text-center">Memuat data...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto mt-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <Sparkles className="text-blue-600" /> Generator Soal AI (Gemini)
        </h1>
        <p className="text-gray-500 mt-1">Buat soal baru dari teks materi menggunakan kecerdasan buatan.</p>
      </div>

      <div className="bg-white border rounded-xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Mata Pelajaran</label>
            <select value={subject} onChange={(e) => {
              setSubject(e.target.value);
              const first = skills.find(s => s.subject === e.target.value);
              if (first) setSkillCode(first.skill_id);
            }} className="w-full p-3 border rounded-lg bg-white">
              {uniqueSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Indikator Soal (Opsional)</label>
            <select value={skillCode} onChange={(e) => setSkillCode(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
              <option value="">-- Materi Baru (Tanpa Indikator) --</option>
              {filteredSkills.map((s) => <option key={s.skill_id} value={s.skill_id}>{s.skill_id} - {s.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Tingkat Kesulitan</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
              <option value="Mudah">Mudah</option>
              <option value="Sedang">Sedang</option>
              <option value="HOTS">HOTS</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Jumlah Soal</label>
            <input type="number" value={count} onChange={(e) => setCount(parseInt(e.target.value))} className="w-full p-3 border rounded-lg" min="1" max="20" />
            <p className="text-xs text-gray-500">Maksimal 20 soal per generate agar AI tidak error.</p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700">Materi Teks</label>
          <textarea 
            value={materialText} 
            onChange={(e) => setMaterialText(e.target.value)} 
            rows={8} 
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            placeholder="Tempel materi pelajaran di sini..."
          ></textarea>
        </div>

        <button onClick={generateWithAI} disabled={isGenerating} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 flex justify-center items-center gap-2">
          {isGenerating ? <><Loader2 className="animate-spin" /> Memproses AI...</> : "✨ Generate Soal dengan AI"}
        </button>
      </div>

      {logs.length > 0 && (
        <div className="bg-gray-900 text-green-400 p-6 rounded-xl font-mono text-sm space-y-2 shadow-lg">
          <h3 className="text-white font-bold mb-4 border-b border-gray-700 pb-2">Terminal Log</h3>
          {logs.map((log, i) => <p key={i}>&gt; {log}</p>)}
        </div>
      )}
    </div>
  );
}
