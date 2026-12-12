"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";
import { isGoodQuestion, normalizeText, questionKey, templateKey } from "@/lib/question-pool";
import { AUTO_KINDS, makeMixed } from "@/lib/auto-questions";
import { MATERI } from "@/lib/materi-map";
import { downloadTable } from "@/lib/backup";
import {
  SCOPES,
  SYSTEM_GENERIC,
  SYSTEM_SOLVER,
  SYSTEM_V3,
  buildGenerationPrompt,
  checkMath,
  mapDifficulty,
  scopesFor,
  type Scope,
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
  const [babId, setBabId] = useState("");
  const [difficulty, setDifficulty] = useState("Campuran");
  const [extraText, setExtraText] = useState("");
  const [autoKind, setAutoKind] = useState("campur");
  const [autoCount, setAutoCount] = useState(10);
  const [aiCount, setAiCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [stats, setStats] = useState<{ n: number; patterns: number } | null>(null);

  useEffect(() => {
    async function fetchSkills() {
      const { data } = await supabase.from("skills").select("*").order("skill_id", { ascending: true });
      if (data && data.length > 0) {
        setSkills(data);
        setSubject(data[0].subject);
        const first = data.find((s: any) => s.subject === data[0].subject);
        setSkillCode(first ? first.skill_id : "");
      }
      setLoadingSkills(false);
    }
    fetchSkills();
  }, []);

  // Berapa soal yang sudah ada untuk materi ini, dan berapa pola kalimat yang berbeda.
  useEffect(() => {
    if (!skillCode) return;
    let cancelled = false;
    async function loadStats() {
      const { data } = await supabase.from("questions").select("prompt").eq("skill_id", skillCode).limit(3000);
      if (cancelled) return;
      const rows = (data || []) as { prompt: string }[];
      setStats({ n: rows.length, patterns: new Set(rows.map((r) => templateKey(r.prompt))).size });
    }
    loadStats();
    return () => {
      cancelled = true;
    };
  }, [skillCode, logs.length]);

  const log = (line: string) => setLogs((prev) => [...prev, line]);

  const info = MATERI[skillCode];
  const subjectScopes = scopesFor(subject);
  const mappedScopes: Scope[] = info ? (info.scopeIds.map((id) => SCOPES.find((s) => s.id === id)).filter(Boolean) as Scope[]) : [];
  const chosenBab = subjectScopes.find((s) => s.id === babId);
  const scopes: Scope[] = mappedScopes.length > 0 ? mappedScopes : chosenBab ? [chosenBab] : [];
  const needsText = scopes.length === 0;
  const autoKinds = info ? AUTO_KINDS.filter((k) => info.autos.includes(k.id)) : [];
  const needsBab = !info && subjectScopes.length > 0;

  const existingKeys = async (subjectName: string) => {
    const existing = new Set<string>();
    for (let from = 0; from < 10000; from += 1000) {
      let res: any = await supabase.from("questions").select("prompt, audio, visual").eq("subject", subjectName).range(from, from + 999);
      if (res.error) res = await supabase.from("questions").select("prompt, audio").eq("subject", subjectName).range(from, from + 999);
      const rows: any[] | null = res.data;
      if (!rows) break;
      rows.forEach((r) => existing.add(questionKey(r)));
      if (rows.length < 1000) break;
    }
    return existing;
  };

  // ---------- Cara 1: otomatis (kunci pasti benar) ----------
  const runAuto = async () => {
    if (autoKinds.length === 0) return;
    setBusy(true);
    setLogs(["⏳ Memeriksa soal yang sudah ada..."]);
    try {
      const existing = await existingKeys(subject);
      const kinds = autoKind === "campur" ? autoKinds.map((k) => k.id) : [autoKind];
      const batch = makeMixed(kinds, autoCount, existing, skillCode);
      if (batch.length === 0) throw new Error("Semua variasi jenis ini sudah ada. Coba Cara 2 (AI) untuk soal baru.");
      const stamp = Date.now();
      const payload = batch.map((q, i) => {
        const row: Record<string, unknown> = {
          id: "AUTO-" + stamp + "-" + i,
          skill_id: skillCode,
          subject,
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
        if (/visual/i.test(error.message)) throw new Error("Kolom 'visual' belum ada di database. Jalankan dulu perintah SQL dari panduan.");
        throw error;
      }
      log("🎉 " + payload.length + " soal ditambahkan." + (batch.length < autoCount ? " Variasi materi ini hampir habis, lanjutkan dengan AI." : ""));
    } catch (e: any) {
      log("❌ " + (e?.message || "Terjadi kesalahan."));
    } finally {
      setBusy(false);
    }
  };

  // ---------- Cara 2: AI + dua pemeriksaan ----------
  const runAI = async () => {
    if (needsText && !extraText.trim()) {
      alert("Materi ini belum punya cakupan buku. Tulis materinya di 'Pengaturan lanjutan'.");
      return;
    }
    setBusy(true);
    setLogs(["⏳ Memeriksa soal yang sudah ada..."]);
    try {
      const known = new Set<string>();
      for (let from = 0; from < 10000; from += 1000) {
        const { data } = await supabase.from("questions").select("prompt").eq("subject", subject).range(from, from + 999);
        if (!data) break;
        data.forEach((row: any) => known.add(normalizeText(row.prompt || "")));
        if (data.length < 1000) break;
      }
      const { data: recent } = await supabase.from("questions").select("prompt").eq("skill_id", skillCode).order("id", { ascending: false }).limit(25);
      const avoidList = (recent || []).map((r: any) => "- " + r.prompt).join("\n") || "- (belum ada)";

      const prompt = buildGenerationPrompt({
        subject,
        scopes,
        extraText,
        difficulty,
        count: aiCount + 6,
        avoidList,
        optionCount: subject === "Matematika" ? 3 : 4,
      });
      log("⏳ AI sedang membuat soal...");
      const generated = parseArray(await askAI(prompt, scopes.length > 0 ? SYSTEM_V3 : SYSTEM_GENERIC, 0.9));
      log("✅ AI membuat " + generated.length + " soal. ⏳ Pemeriksaan tahap 1...");

      const limits = scopes.map((s) => s.maxNumber).filter((n): n is number => typeof n === "number");
      const maxNumber = limits.length > 0 ? Math.max(...limits) : undefined;
      const why: Record<string, number> = {};
      const reject = (reason: string) => {
        why[reason] = (why[reason] || 0) + 1;
      };
      const stage1: any[] = [];
      for (const q of generated) {
        const options = Array.isArray(q.options) ? q.options.map((o: unknown) => String(o).trim()) : [];
        const answer = String(q.answer ?? "").trim();
        const key = normalizeText(String(q.prompt || ""));
        if (q.status !== "READY") reject("status bukan READY");
        else if (q.needs_visual || q.needs_audio) reject("butuh gambar/suara");
        else if (!isGoodQuestion({ id: "x", prompt: q.prompt, options_json: options, answer })) reject("bentuk soal rusak");
        else if (normalizeText(String(q.recomputed_answer ?? "")) !== normalizeText(answer)) reject("hitung ulang berbeda");
        else if (subject === "Matematika" && checkMath(String(q.prompt), answer, maxNumber) !== "ok") reject("hitungan/batas angka salah");
        else if (known.has(key)) reject("kembar dengan soal lama");
        else {
          known.add(key);
          stage1.push({ ...q, options, answer });
        }
      }
      log("🔍 Lolos tahap 1: " + stage1.length + " dari " + generated.length);
      if (stage1.length === 0) throw new Error("Semua soal ditolak. Alasan: " + JSON.stringify(why));

      log("⏳ Pemeriksaan tahap 2 (AI menjawab sendiri)...");
      const solverPrompt = stage1.map((q, i) => i + 1 + ". " + q.prompt + "\n   Pilihan: " + q.options.join(" | ")).join("\n");
      const solved = parseArray(await askAI(solverPrompt, SYSTEM_SOLVER, 0));
      const accepted: any[] = [];
      stage1.forEach((q, i) => {
        if (normalizeText(String(solved[i] ?? "")) === normalizeText(q.answer)) accepted.push(q);
        else reject("jawaban uji berbeda dari kunci");
      });
      const final = accepted.slice(0, aiCount);
      log("🔍 Lolos tahap 2: " + accepted.length + ". Ditolak: " + (Object.keys(why).length ? JSON.stringify(why) : "tidak ada"));
      if (final.length === 0) throw new Error("Tidak ada soal yang lolos pemeriksaan. Coba lagi.");

      const stamp = Date.now();
      const payload = final.map((q: any, i: number) => ({
        id: "AI-" + stamp + "-" + i + "-" + Math.random().toString(36).slice(2, 6),
        skill_id: skillCode,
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
      setExtraText("");
    } catch (e: any) {
      log("❌ " + (e?.message || "Terjadi kesalahan."));
    } finally {
      setBusy(false);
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

  const subjectsList = [...new Set(skills.map((s) => s.subject))];
  const skillsOfSubject = skills.filter((s) => s.subject === subject);

  if (loadingSkills) return <div className="p-8 text-center">Memuat data...</div>;

  return (
    <div className="mx-auto mt-2 max-w-4xl space-y-6 p-4 sm:p-8">
      <div className="flex items-center gap-4">
        <span className="kid-owl text-6xl" aria-hidden="true">✨</span>
        <div>
          <h1 className="text-3xl font-bold">Buat Soal Baru</h1>
          <p className="mt-1 text-muted-foreground">Pilih materi, lalu pilih cara membuat soal. Sisanya terisi sendiri.</p>
        </div>
      </div>

      {/* LANGKAH 1 */}
      <div className="space-y-4 rounded-3xl bg-card p-6 shadow-sm">
        <h2 className="text-xl font-bold">1️⃣ Pilih materi</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-sm font-bold">Mata pelajaran</label>
            <select
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setBabId("");
                const first = skills.find((s) => s.subject === e.target.value);
                setSkillCode(first ? first.skill_id : "");
              }}
              className="w-full rounded-2xl border bg-card p-3"
            >
              {subjectsList.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-bold">Materi</label>
            <select value={skillCode} onChange={(e) => setSkillCode(e.target.value)} className="w-full rounded-2xl border bg-card p-3">
              {skillsOfSubject.map((s) => (
                <option key={s.skill_id} value={s.skill_id}>
                  {s.name}{MATERI[s.skill_id]?.beyondBook ? " (pengayaan)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {needsBab && (
          <div className="space-y-1">
            <label className="text-sm font-bold">Bab di buku</label>
            <select value={babId} onChange={(e) => setBabId(e.target.value)} className="w-full rounded-2xl border bg-card p-3">
              <option value="">-- Pilih bab --</option>
              {subjectScopes.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-2 rounded-2xl bg-muted p-4 text-sm">
          <p>
            <b>📘 Cakupan:</b>{" "}
            {scopes.length > 0 ? scopes.map((s) => s.label).join(" + ") : needsBab ? "Pilih bab di atas." : "Belum ada cakupan buku untuk materi ini. Tulis materinya di Pengaturan lanjutan."}
          </p>
          {info?.beyondBook && <p className="text-amber-700">⚠️ Materi ini di luar buku Kelas 2 (pengayaan). Sebaiknya dikerjakan setelah materi buku dikuasai.</p>}
          {stats && (
            <p>
              <b>📚 Sudah ada:</b> {stats.n} soal dengan {stats.patterns} pola kalimat berbeda.
              {stats.n >= 50 && stats.patterns <= 3 && <span className="text-amber-700"> ⚠️ Polanya sedikit, jadi soal terasa berulang. Tambahkan soal baru.</span>}
            </p>
          )}
          {info?.tip && <p className="text-muted-foreground">💡 {info.tip}</p>}
        </div>
      </div>

      {/* LANGKAH 2 */}
      <div className="space-y-4 rounded-3xl bg-card p-6 shadow-sm">
        <h2 className="text-xl font-bold">2️⃣ Pilih cara membuat soal</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-2xl border-2 border-border p-4">
            <h3 className="font-bold">⚙️ Otomatis <span className="text-sm font-medium text-green-700">(kunci pasti benar)</span></h3>
            {autoKinds.length > 0 ? (
              <>
                <p className="text-sm text-muted-foreground">Dibuat oleh program. Termasuk soal bergambar atau audio bila cocok.</p>
                {autoKinds.length > 1 && (
                  <select value={autoKind} onChange={(e) => setAutoKind(e.target.value)} className="w-full rounded-2xl border bg-card p-2 text-sm">
                    <option value="campur">Semua jenis (campuran)</option>
                    {autoKinds.map((k) => (
                      <option key={k.id} value={k.id}>{k.label}</option>
                    ))}
                  </select>
                )}
                {autoKinds.length === 1 && <p className="text-sm font-medium">{autoKinds[0].label}</p>}
                <select value={autoCount} onChange={(e) => setAutoCount(Number(e.target.value))} className="w-full rounded-2xl border bg-card p-2 text-sm">
                  <option value={5}>5 soal</option>
                  <option value={10}>10 soal</option>
                  <option value={20}>20 soal</option>
                </select>
                <button onClick={runAuto} disabled={busy} className="w-full rounded-full bg-secondary py-3 font-bold text-secondary-foreground hover:opacity-90 disabled:opacity-50">
                  {busy ? "Memproses..." : "➕ Buat otomatis"}
                </button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada jenis otomatis untuk materi ini. Pakai AI di sebelah.</p>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border-2 border-border p-4">
            <h3 className="font-bold">🤖 Dengan AI <span className="text-sm font-medium text-muted-foreground">(lebih bervariasi)</span></h3>
            <p className="text-sm text-muted-foreground">AI membuat soal sesuai cakupan, lalu diperiksa dua kali sebelum disimpan.</p>
            <select value={aiCount} onChange={(e) => setAiCount(Number(e.target.value))} className="w-full rounded-2xl border bg-card p-2 text-sm">
              <option value={5}>5 soal</option>
              <option value={10}>10 soal</option>
              <option value={20}>20 soal</option>
            </select>
            <button onClick={runAI} disabled={busy || (needsBab && !babId)} className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {busy ? (<span className="inline-flex items-center gap-2"><Loader2 className="animate-spin" /> Memproses...</span>) : "✨ Buat dengan AI"}
            </button>
          </div>
        </div>

        <details className="rounded-2xl bg-muted p-4 text-sm">
          <summary className="cursor-pointer font-bold">Pengaturan lanjutan</summary>
          <div className="mt-3 space-y-3">
            <div className="space-y-1">
              <label className="font-bold">Tingkat kesulitan (untuk AI)</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full rounded-2xl border bg-card p-2">
                <option value="Campuran">Campuran (40% mudah, 40% sedang, 20% menantang)</option>
                <option value="Mudah">Mudah</option>
                <option value="Sedang">Sedang</option>
                <option value="HOTS">Menantang (HOTS)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-bold">{needsText ? "Materi (wajib diisi)" : "Catatan tambahan (opsional)"}</label>
              <textarea
                value={extraText}
                onChange={(e) => setExtraText(e.target.value)}
                rows={4}
                className="w-full rounded-2xl border bg-card p-3"
                placeholder={needsText ? "Tempel atau tulis materi pelajaran di sini..." : "Contoh: fokus pada soal cerita tentang jajanan"}
              />
            </div>
          </div>
        </details>
      </div>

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
