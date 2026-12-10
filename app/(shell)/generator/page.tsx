"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";
import { isGoodQuestion, normalizeText, questionKey } from "@/lib/question-pool";
import { AUTO_KINDS, makeBatch } from "@/lib/auto-questions";
import { downloadTable } from "@/lib/backup";
import {
  SYSTEM_GENERIC,
  SYSTEM_SOLVER,
  SYSTEM_V3,
  buildGenerationPrompt,
  checkMath,
  mapDifficulty,
  scopesFor,
} from "@/lib/assessment-prompt";

async function askAI(prompt: string, system: string, temperature: number): Promise<string> {
  const response = await fetch("/api/generate-soal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, system, temperature }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Gagal menghubungi server AI");
  return String(data.text);
}

function parseArray(text: string): any[] {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Format dari AI tidak valid.");
  const value = JSON.parse(match[0]);
  if (!Array.isArray(value)) throw new Error("Format dari AI tidak valid.");
  return value;
}

export default function GeneratorPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(true);

  const [subject, setSubject] = useState("");
  const [skillCode, setSkillCode] = useState("");
  const [scopeId, setScopeId] = useState("");
  const [difficulty, setDifficulty] = useState("Campuran");
  const [count, setCount] = useState(10);
  const [materialText, setMaterialText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [autoKind, setAutoKind] = useState("");
  const [autoCount, setAutoCount] = useState(10);
  const [autoBusy, setAutoBusy] = useState(false);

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

  const log = (line: string) => setLogs((prev) => [...prev, line]);

  const generateWithAI = async () => {
    const scopes = scopesFor(subject);
    const scope = scopes.find((s) => s.id === scopeId) || null;
    if (!scope && !materialText.trim()) {
      alert("Pilih cakupan buku atau tulis materi terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setLogs(["⏳ Memeriksa soal yang sudah ada..."]);

    try {
      // 1. Soal lama: untuk mencegah pengulangan.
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

      // 2. Buat soal (aturan Master Prompt V3).
      const useV3 = scopes.length > 0;
      const prompt = buildGenerationPrompt({
        subject,
        scope,
        extraText: materialText,
        difficulty,
        count: count + 6,
        avoidList,
        optionCount: subject === "Matematika" ? 3 : 4,
      });
      log("⏳ AI sedang membuat soal...");
      const generated = parseArray(await askAI(prompt, useV3 ? SYSTEM_V3 : SYSTEM_GENERIC, 0.9));
      log("✅ AI membuat " + generated.length + " soal. ⏳ Pemeriksaan tahap 1...");

      // 3. Pemeriksaan tahap 1 (aturan di kode).
      const why: Record<string, number> = {};
      const reject = (reason: string) => { why[reason] = (why[reason] || 0) + 1; };
      const stage1: any[] = [];
      for (const q of generated) {
        const options = Array.isArray(q.options) ? q.options.map((o: unknown) => String(o).trim()) : [];
        const answer = String(q.answer ?? "").trim();
        const key = normalizeText(String(q.prompt || ""));
        if (q.status !== "READY") reject("status bukan READY");
        else if (q.needs_visual || q.needs_audio) reject("butuh gambar/suara");
        else if (!isGoodQuestion({ id: "x", prompt: q.prompt, options_json: options, answer })) reject("bentuk soal rusak");
        else if (normalizeText(String(q.recomputed_answer ?? "")) !== normalizeText(answer)) reject("hitung ulang berbeda");
        else if (subject === "Matematika" && checkMath(String(q.prompt), answer, scope?.maxNumber) !== "ok") reject("hitungan/batas angka salah");
        else if (known.has(key)) reject("kembar dengan soal lama");
        else {
          known.add(key);
          stage1.push({ ...q, options, answer });
        }
      }
      log("🔍 Lolos tahap 1: " + stage1.length + " dari " + generated.length);
      if (stage1.length === 0) throw new Error("Semua soal ditolak. Alasan: " + JSON.stringify(why));

      // 4. Pemeriksaan tahap 2: AI menjawab sendiri tanpa melihat kunci.
      log("⏳ Pemeriksaan tahap 2 (AI menjawab sendiri)...");
      const solverPrompt = stage1
        .map((q, i) => (i + 1) + ". " + q.prompt + "\n   Pilihan: " + q.options.join(" | "))
        .join("\n");
      const solved = parseArray(await askAI(solverPrompt, SYSTEM_SOLVER, 0));
      const accepted: any[] = [];
      stage1.forEach((q, i) => {
        if (normalizeText(String(solved[i] ?? "")) === normalizeText(q.answer)) accepted.push(q);
        else reject("jawaban uji berbeda dari kunci");
      });
      const final = accepted.slice(0, count);
      log("🔍 Lolos tahap 2: " + accepted.length + ". Ditolak: " + (Object.keys(why).length ? JSON.stringify(why) : "tidak ada"));
      if (final.length === 0) throw new Error("Tidak ada soal yang lolos pemeriksaan. Coba lagi.");

      // 5. Simpan.
      log("⏳ Menyimpan ke database...");
      const stamp = Date.now();
      const payload = final.map((q: any, i: number) => ({
        id: "AI-" + stamp + "-" + i + "-" + Math.random().toString(36).slice(2, 6),
        skill_id: skillCode || "GEN-AI",
        subject,
        q_type: "MCQ",
        difficulty: mapDifficulty(q.difficulty, difficulty),
        prompt: String(q.prompt).trim(),
        options_json: q.options,
        answer: q.answer,
        explain: q.explanation || q.explain || null,
      }));
      const { error } = await supabase.from("questions").insert(payload);
      if (error) throw error;

      log("🎉 SUKSES! " + payload.length + " soal baru lolos 2 pemeriksaan dan tersimpan.");
      setMaterialText("");
    } catch (error: any) {
      log("❌ " + (error?.message || "Terjadi kesalahan."));
    } finally {
      setIsGenerating(false);
    }
  };

  const backup = async (table: string, file: string) => {
    setLogs(["⏳ Menyiapkan cadangan " + table + "..."]);
    try {
      const n = await downloadTable(table, file);
      log(n > 0 ? "✅ " + n + " baris diunduh ke " + file : "Tabel " + table + " masih kosong.");
    } catch (e: any) {
      log("❌ " + (e?.message || "Gagal membuat cadangan."));
    }
  };

  const addAuto = async () => {
    const kinds = AUTO_KINDS.filter((k) => k.subject === subject);
    const kind = kinds.find((k) => k.id === autoKind) ?? kinds[0];
    if (!kind) return;
    setAutoBusy(true);
    setLogs(["⏳ Memeriksa soal yang sudah ada..."]);
    try {
      const existing = new Set<string>();
      for (let from = 0; from < 10000; from += 1000) {
        let res: any = await supabase.from("questions").select("prompt, audio, visual").eq("subject", kind.subject).range(from, from + 999);
        if (res.error) res = await supabase.from("questions").select("prompt, audio").eq("subject", kind.subject).range(from, from + 999);
        const rows: any[] | null = res.data;
        if (!rows) break;
        rows.forEach((r) => existing.add(questionKey(r)));
        if (rows.length < 1000) break;
      }
      const batch = makeBatch(kind.id, autoCount, existing);
      if (batch.length === 0) throw new Error("Semua variasi jenis ini sudah ada di bank soal. Pilih jenis lain.");
      const stamp = Date.now();
      const payload = batch.map((q, i) => {
        const row: Record<string, unknown> = {
          id: "AUTO-" + stamp + "-" + i,
          skill_id: q.skill_id,
          subject: q.subject,
          q_type: "MCQ",
          difficulty: q.difficulty,
          prompt: q.prompt,
          options_json: q.options,
          answer: q.answer,
          explain: q.explain,
        };
        if (q.audio) row.audio = q.audio;
        if (q.visual) row.visual = q.visual;
        return row;
      });
      const { error } = await supabase.from("questions").insert(payload);
      if (error) {
        if (/visual/i.test(error.message)) {
          throw new Error("Kolom 'visual' belum ada di database. Jalankan dulu perintah dari file docs/tambah-kolom-gambar.sql di Supabase.");
        }
        throw error;
      }
      log("🎉 " + payload.length + " soal ditambahkan (" + kind.label + ")." + (batch.length < autoCount ? " Variasi jenis ini hampir habis." : ""));
    } catch (e: any) {
      log("❌ " + (e?.message || "Terjadi kesalahan."));
    } finally {
      setAutoBusy(false);
    }
  };

  const autoKinds = AUTO_KINDS.filter((k) => k.subject === subject);
  const uniqueSubjects = [...new Set(skills.map((s) => s.subject))];
  const filteredSkills = skills.filter((s) => s.subject === subject);
  const scopes = scopesFor(subject);

  if (loadingSkills) return <div className="p-8 text-center">Memuat data...</div>;

  return (
    <div className="mx-auto mt-2 max-w-4xl space-y-8 p-4 sm:p-8">
      <div className="flex items-center gap-4">
        <span className="kid-owl text-6xl" aria-hidden="true">✨</span>
        <div>
          <h1 className="text-3xl font-bold">Buat Soal Baru</h1>
          <p className="mt-1 text-muted-foreground">
            Soal dibuat AI sesuai batas buku, lalu diperiksa dua kali sebelum disimpan.
          </p>
        </div>
      </div>

      <div className="space-y-6 rounded-3xl bg-card p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-bold">Mata Pelajaran</label>
            <select
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setScopeId("");
                const first = skills.find((s) => s.subject === e.target.value);
                if (first) setSkillCode(first.skill_id);
              }}
              className="w-full rounded-2xl border bg-card p-3"
            >
              {uniqueSubjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold">Indikator Soal (Opsional)</label>
            <select value={skillCode} onChange={(e) => setSkillCode(e.target.value)} className="w-full rounded-2xl border bg-card p-3">
              <option value="">-- Materi Baru (Tanpa Indikator) --</option>
              {filteredSkills.map((s) => (
                <option key={s.skill_id} value={s.skill_id}>{s.skill_id} - {s.name}</option>
              ))}
            </select>
          </div>

          {scopes.length > 0 && (
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-bold">Cakupan Buku (disarankan)</label>
              <select value={scopeId} onChange={(e) => setScopeId(e.target.value)} className="w-full rounded-2xl border bg-card p-3">
                <option value="">-- Tulis materi sendiri di bawah --</option>
                {scopes.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-bold">Tingkat Kesulitan</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full rounded-2xl border bg-card p-3">
              <option value="Campuran">Campuran (40% mudah, 40% sedang, 20% menantang)</option>
              <option value="Mudah">Mudah</option>
              <option value="Sedang">Sedang</option>
              <option value="HOTS">Menantang (HOTS)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold">Jumlah Soal</label>
            <input
              type="number"
              value={count}
              onChange={(e) => setCount(Math.min(20, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-full rounded-2xl border p-3"
              min="1"
              max="20"
            />
            <p className="text-xs text-muted-foreground">Maksimal 20 soal. Soal yang tidak lolos pemeriksaan tidak disimpan.</p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold">{scopes.length > 0 ? "Catatan Tambahan (opsional)" : "Materi Teks"}</label>
          <textarea
            value={materialText}
            onChange={(e) => setMaterialText(e.target.value)}
            rows={6}
            className="w-full rounded-2xl border p-3 text-sm focus:ring-2 focus:ring-primary"
            placeholder={scopes.length > 0 ? "Contoh: fokus pada soal cerita tentang jajanan" : "Tempel materi pelajaran di sini..."}
          />
        </div>

        <button
          onClick={generateWithAI}
          disabled={isGenerating}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-xl font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {isGenerating ? (<><Loader2 className="animate-spin" /> Memproses AI...</>) : "✨ Buat Soal"}
        </button>
      </div>

      {autoKinds.length > 0 && (
        <div className="space-y-4 rounded-3xl bg-card p-6 shadow-sm">
          <div>
            <h2 className="text-xl font-bold">🖼️ Soal Bergambar dan Audio (otomatis)</h2>
            <p className="text-sm text-muted-foreground">Dibuat oleh program, bukan AI, jadi kunci jawabannya pasti benar.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <select
              value={autoKinds.some((k) => k.id === autoKind) ? autoKind : autoKinds[0].id}
              onChange={(e) => setAutoKind(e.target.value)}
              className="rounded-2xl border bg-card p-3 md:col-span-2"
            >
              {autoKinds.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>
              ))}
            </select>
            <select value={autoCount} onChange={(e) => setAutoCount(Number(e.target.value))} className="rounded-2xl border bg-card p-3">
              <option value={5}>5 soal</option>
              <option value={10}>10 soal</option>
              <option value={20}>20 soal</option>
            </select>
          </div>
          <button
            onClick={addAuto}
            disabled={autoBusy}
            className="w-full rounded-full bg-secondary py-3 text-lg font-bold text-secondary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {autoBusy ? "Menambah..." : "➕ Tambah ke Bank Soal"}
          </button>
        </div>
      )}

      <div className="space-y-3 rounded-3xl bg-card p-6 shadow-sm">
        <h2 className="text-xl font-bold">💾 Cadangan Data</h2>
        <p className="text-sm text-muted-foreground">Unduh salinan data ke komputer. Lakukan sebulan sekali dan simpan di Google Drive.</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => backup("questions", "cadangan-soal.csv")} className="rounded-full bg-secondary px-5 py-2 font-bold text-secondary-foreground hover:opacity-90">⬇️ Bank Soal</button>
          <button onClick={() => backup("quiz_attempts", "cadangan-riwayat.csv")} className="rounded-full bg-secondary px-5 py-2 font-bold text-secondary-foreground hover:opacity-90">⬇️ Riwayat Latihan</button>
          <button onClick={() => backup("question_results", "cadangan-hasil-per-soal.csv")} className="rounded-full bg-secondary px-5 py-2 font-bold text-secondary-foreground hover:opacity-90">⬇️ Hasil per Soal</button>
        </div>
      </div>

      {logs.length > 0 && (
        <div className="space-y-2 rounded-3xl bg-gray-900 p-6 font-mono text-sm text-green-400 shadow-lg">
          <h3 className="mb-4 border-b border-gray-700 pb-2 font-bold text-white">Catatan Proses</h3>
          {logs.map((l, i) => (
            <p key={i}>&gt; {l}</p>
          ))}
        </div>
      )}
    </div>
  );
}
