"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Sparkles, Loader2 } from "lucide-react";
import { isGoodQuestion, normalizeText } from "@/lib/question-pool";

const SYSTEM_PROMPT = `Kamu adalah guru SD kelas 2 yang berpengalaman dengan Kurikulum Merdeka di Indonesia.
Muridmu berumur 7-8 tahun. Buat soal yang mudah dipahami, menyenangkan, dan benar secara isi.
ATURAN WAJIB:
1. Kalimat soal pendek (maksimal 20 kata), kata sehari-hari, tanpa istilah sulit.
2. Pakai konteks anak Indonesia: nama (Budi, Sari, Dimas, Ani, Rafi), jajanan, hewan, sekolah, keluarga, mainan.
3. Setiap soal punya TEPAT 4 pilihan yang berbeda. Hanya 1 yang benar. Pilihan salah harus masuk akal, bukan asal-asalan.
4. Kunci jawaban ditulis PERSIS sama dengan salah satu pilihan.
5. Penjelasan 1-2 kalimat sederhana, boleh memberi semangat.
6. Setiap soal harus berbeda: ganti angka, benda, nama, dan bentuk pertanyaan. Dilarang mengulang atau memparafrase soal yang tercantum di "SOAL YANG SUDAH ADA".
7. Matematika: bilangan sampai 999, jumlah dan kurang, kali dan bagi sederhana, bangun datar, panjang, waktu, uang.
   English: kosakata dasar level A1 (warna, angka, keluarga, benda kelas, hewan, makanan). Kalimat sangat singkat; penjelasan boleh berbahasa Indonesia.
8. Jangan membuat soal yang butuh gambar, tabel, atau suara.`;

export default function GeneratorPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(true);
  
  const [subject, setSubject] = useState("");
  const [skillCode, setSkillCode] = useState("");
  const [difficulty, setDifficulty] = useState("Mudah");
  const [count, setCount] = useState(10);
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
    setLogs(["⏳ Memeriksa soal yang sudah ada..."]);

    try {
      // 1. Ambil kalimat soal lama untuk mencegah pengulangan.
      const known = new Set<string>();
      for (let from = 0; from < 10000; from += 1000) {
        const { data } = await supabase.from("questions").select("prompt").eq("subject", subject).range(from, from + 999);
        if (!data) break;
        data.forEach((row: any) => known.add(normalizeText(row.prompt || "")));
        if (data.length < 1000) break;
      }

      let recentQuery = supabase.from("questions").select("prompt").eq("subject", subject);
      if (skillCode) recentQuery = recentQuery.eq("skill_id", skillCode);
      const { data: recent } = await recentQuery.order("id", { ascending: false }).limit(25);
      const avoidList = (recent || []).map((r: any) => "- " + r.prompt).join("\n") || "- (belum ada)";

      const levelGuide: Record<string, string> = {
        Mudah: "Satu langkah berpikir, langsung dari materi.",
        Sedang: "Dua langkah berpikir atau soal cerita pendek.",
        HOTS: "Penalaran sederhana (membandingkan, mencari kesalahan, atau menebak pola) tetap sesuai kelas 2.",
      };

      const wanted = count + 5; // minta lebih banyak, karena sebagian bisa ditolak pemeriksa
      const prompt = "Buat " + wanted + " soal pilihan ganda untuk mata pelajaran \"" + subject + "\".\n" +
        "Tingkat kesulitan: " + difficulty + " (" + (levelGuide[difficulty] || "") + ")\n" +
        "Materi:\n\"\"\"\n" + materialText + "\n\"\"\"\n\n" +
        "SOAL YANG SUDAH ADA (jangan diulang atau diparafrase):\n" + avoidList + "\n\n" +
        "Keluarkan HANYA JSON array: " +
        "[{\"q_type\":\"MCQ\",\"difficulty\":\"" + difficulty + "\",\"prompt\":\"...\",\"options\":[\"...\",\"...\",\"...\",\"...\"],\"answer\":\"(sama persis dengan salah satu options)\",\"explain\":\"...\"}]";

      setLogs((prev) => [...prev, "⏳ Menghubungi Server AI..."]);
      const response = await fetch("/api/generate-soal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, system: SYSTEM_PROMPT }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menghubungi server AI");

      const jsonMatch = String(data.text).match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("Format dari AI tidak valid.");
      const generated: any[] = JSON.parse(jsonMatch[0]);
      setLogs((prev) => [...prev, "✅ AI membuat " + generated.length + " soal. ⏳ Memeriksa kualitas..."]);

      // 2. Periksa: soal harus layak untuk anak dan tidak kembar dengan soal lama.
      const accepted: any[] = [];
      let rejectedBad = 0;
      let rejectedDup = 0;
      for (const q of generated) {
        const key = normalizeText(String(q.prompt || ""));
        if (!isGoodQuestion({ id: "x", prompt: q.prompt, options_json: q.options, answer: q.answer })) {
          rejectedBad++;
          continue;
        }
        if (known.has(key)) {
          rejectedDup++;
          continue;
        }
        known.add(key);
        accepted.push(q);
        if (accepted.length >= count) break;
      }

      if (accepted.length === 0) throw new Error("Semua soal ditolak pemeriksa. Coba materi yang lebih jelas.");
      setLogs((prev) => [...prev, "🔍 Lolos: " + accepted.length + " | Ditolak rusak: " + rejectedBad + " | Ditolak kembar: " + rejectedDup, "⏳ Menyimpan ke database..."]);

      const stamp = Date.now();
      const payload = accepted.map((q: any, i: number) => ({
        id: "AI-" + stamp + "-" + i + "-" + Math.random().toString(36).slice(2, 6),
        skill_id: skillCode || "GEN-AI",
        subject: subject,
        q_type: "MCQ",
        difficulty: q.difficulty || difficulty,
        prompt: String(q.prompt).trim(),
        options_json: q.options.map((o: unknown) => String(o).trim()),
        answer: String(q.answer).trim(),
        explain: q.explain,
      }));

      const { error } = await supabase.from("questions").insert(payload);
      if (error) throw error;

      setLogs((prev) => [...prev, "🎉 SUKSES! " + payload.length + " soal baru telah ditambahkan."]);
      setMaterialText("");
    } catch (error: any) {
      setLogs((prev) => [...prev, "❌ Error: " + error.message]);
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
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
          <Sparkles className="text-primary" /> Generator Soal AI (Gemini)
        </h1>
        <p className="text-muted-foreground mt-1">Buat soal baru dari teks materi menggunakan kecerdasan buatan.</p>
      </div>

      <div className="bg-card border rounded-3xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground">Mata Pelajaran</label>
            <select value={subject} onChange={(e) => {
              setSubject(e.target.value);
              const first = skills.find(s => s.subject === e.target.value);
              if (first) setSkillCode(first.skill_id);
            }} className="w-full p-3 border rounded-2xl bg-card">
              {uniqueSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground">Indikator Soal (Opsional)</label>
            <select value={skillCode} onChange={(e) => setSkillCode(e.target.value)} className="w-full p-3 border rounded-2xl bg-card">
              <option value="">-- Materi Baru (Tanpa Indikator) --</option>
              {filteredSkills.map((s) => <option key={s.skill_id} value={s.skill_id}>{s.skill_id} - {s.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground">Tingkat Kesulitan</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full p-3 border rounded-2xl bg-card">
              <option value="Mudah">Mudah</option>
              <option value="Sedang">Sedang</option>
              <option value="HOTS">HOTS</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground">Jumlah Soal</label>
            <input type="number" value={count} onChange={(e) => setCount(parseInt(e.target.value))} className="w-full p-3 border rounded-2xl" min="1" max="20" />
            <p className="text-xs text-muted-foreground">Maksimal 20 soal per generate.</p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground">Materi Teks</label>
          <textarea 
            value={materialText} 
            onChange={(e) => setMaterialText(e.target.value)} 
            rows={8} 
            className="w-full p-3 border rounded-2xl focus:ring-2 focus:ring-primary font-mono text-sm"
            placeholder="Tempel materi pelajaran di sini..."
          ></textarea>
        </div>

        <button onClick={generateWithAI} disabled={isGenerating} className="w-full bg-primary text-primary-foreground text-white py-3 rounded-2xl font-bold hover:opacity-90 disabled:opacity-50 flex justify-center items-center gap-2">
          {isGenerating ? <><Loader2 className="animate-spin" /> Memproses AI...</> : "✨ Generate Soal dengan AI"}
        </button>
      </div>

      {logs.length > 0 && (
        <div className="bg-gray-900 text-green-400 p-6 rounded-3xl font-mono text-sm space-y-2 shadow-lg">
          <h3 className="text-white font-bold mb-4 border-b border-gray-700 pb-2">Terminal Log</h3>
          {logs.map((log, i) => <p key={i}>&gt; {log}</p>)}
        </div>
      )}
    </div>
  );
}
