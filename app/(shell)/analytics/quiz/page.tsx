"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useSearchParams, useRouter } from "next/navigation";
import { Heart, Timer, XCircle, CheckCircle2 } from "lucide-react";
import { AudioButton, QuestionVisual, SpeakPractice, VerticalSum } from "@/components/kid/question-media";
import { parseVertical } from "@/lib/vertical";
import { dedupeByPrompt, isBeyondBook, isGoodQuestion, parseOptions, pickAdaptive, pickFresh, shuffle } from "@/lib/question-pool";
import { accuracyOf, computeMastery, dueQuestionIds, skillWeights, type ResultRow } from "@/lib/mastery";

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const subjectFilter = searchParams.get("subject") || "Matematika";
  const limitCount = parseInt(searchParams.get("count") || "10");
  const studentName = searchParams.get("student") || "Siswa";
  const level = searchParams.get("level") || "buku";
  const mode = searchParams.get("mode") || "pintar";

  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [totalDikerjakan, setTotalDikerjakan] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(30);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    async function fetchQuestions() {
      // Ambil SEMUA soal mapel ini (per 1000 baris), bukan hanya 100 soal pertama.
      const all: any[] = [];
      for (let from = 0; from < 20000; from += 1000) {
        const { data, error } = await supabase
          .from("questions")
          .select("*")
          .eq("subject", subjectFilter)
          .range(from, from + 999);
        if (error || !data) break;
        all.push(...data);
        if (data.length < 1000) break;
      }

      // Buang soal rusak dan soal kembar; kalau semuanya rusak, pakai apa adanya.
      let pool = dedupeByPrompt(all.filter(isGoodQuestion));
      if (pool.length === 0) pool = dedupeByPrompt(all);

      // Matematika: secara bawaan hanya soal sesuai buku Kelas II (tambah/kurang sampai 20).
      if (subjectFilter === "Matematika" && level !== "semua") {
        const inBook = pool.filter((q) => !isBeyondBook(q));
        if (inBook.length > 0) pool = inBook;
      }

      // Soal yang ditandai "aneh" tidak dipakai lagi.
      const flagRes = await supabase.from("question_flags").select("question_id").limit(5000);
      const flagged = new Set<string>((flagRes.error ? [] : flagRes.data || []).map((f: { question_id: string }) => f.question_id));
      if (flagged.size > 0) {
        const clean = pool.filter((q) => !flagged.has(q.id));
        if (clean.length > 0) pool = clean;
      }

      // Ingat soal yang sudah pernah muncul di perangkat ini.
      const storeKey = "banafsha-seen:" + studentName + ":" + subjectFilter;
      let seen: string[] = [];
      try {
        seen = JSON.parse(localStorage.getItem(storeKey) || "[]");
      } catch {
        seen = [];
      }

      // Hitung berapa kali tiap soal sudah muncul: soal yang sering muncul "ditarik", digantikan soal lain.
      const res = await supabase
        .from("question_results")
        .select("student_name, subject, skill_id, question_id, is_correct, created_at")
        .eq("student_name", studentName)
        .eq("subject", subjectFilter)
        .order("created_at", { ascending: false })
        .limit(5000);
      const rows = (res.error ? [] : res.data || []) as ResultRow[];
      const exposure = new Map<string, number>();
      rows.forEach((r) => {
        if (r.question_id) exposure.set(r.question_id, (exposure.get(r.question_id) ?? 0) + 1);
      });

      // Latihan pintar: ulang soal yang pernah salah, dan perbanyak materi yang masih lemah.
      const result =
        mode === "pintar"
          ? pickAdaptive(pool, limitCount, seen, {
              exposure,
              skillWeights: skillWeights(computeMastery(rows)),
              dueIds: dueQuestionIds(rows),
              subjectAccuracy: accuracyOf(rows),
            })
          : pickFresh(pool, limitCount, seen, exposure);
      try {
        localStorage.setItem(storeKey, JSON.stringify(result.seen));
      } catch {
        // abaikan jika penyimpanan browser tidak tersedia
      }

      // Urutan pilihan jawaban juga diacak.
      const prepared = result.picked.map((q) => {
        const opts = parseOptions(q.options_json);
        return opts.length > 0 ? { ...q, options_json: shuffle(opts) } : q;
      });
      setQuestions(prepared);
      setTimeLeft(prepared[0]?.audio ? 45 : 30);
      setLoading(false);
    }
    fetchQuestions();
  }, [subjectFilter, limitCount, level, mode]);

  useEffect(() => {
    if (selectedAnswer === null && !isFinished && !isGameOver && questions.length > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            handleTimeOut();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, selectedAnswer, isFinished, isGameOver, questions.length]);

  useEffect(() => {
    async function saveResult() {
      if ((isFinished || isGameOver) && questions.length > 0) {
        await supabase.from("quiz_attempts").insert({
          student_name: studentName,
          subject: subjectFilter,
          total_questions: totalDikerjakan || questions.length,
          correct_count: score,
          score_pct: Math.round((score / (totalDikerjakan || questions.length)) * 100) || 0,
          duration_sec: 0,
        });
        // Hasil per soal (untuk rincian materi di Riwayat Belajar). Diabaikan bila tabelnya belum dibuat.
        await supabase.from("question_results").insert(
          history.map((h) => ({
            student_name: studentName,
            subject: subjectFilter,
            skill_id: h.skillId,
            question_id: h.questionId,
            is_correct: h.isCorrect,
          })),
        );

        const wrongAnswers = history.filter(h => !h.isCorrect);
        if (wrongAnswers.length > 0) {
          const mistakesPayload = wrongAnswers.map(h => ({
            student_name: studentName,
            subject: subjectFilter,
            question_prompt: h.prompt,
            wrong_answer: h.userAnswer,
            correct_answer: h.correctAnswer
          }));
          await supabase.from("mistakes").insert(mistakesPayload);
        }
      }
    }
    saveResult();
  }, [isFinished, isGameOver]);

  if (loading) return <div className="p-8 text-center mt-10">Menyiapkan soal...</div>;
  
  if (questions.length === 0) {
    return (
      <div className="p-8 text-center mt-10 space-y-4">
        <p className="text-muted-foreground">Belum ada soal untuk mapel ini.</p>
        <button onClick={() => router.push('/analytics')} className="bg-primary text-primary-foreground text-white px-6 py-2 rounded-2xl font-bold hover:opacity-90">
          Kembali ke Menu
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  function handleTimeOut() {
    if (selectedAnswer !== null) return;
    setSelectedAnswer("WAKTU_HABIS");
    setLives((prev) => prev - 1);
    setTotalDikerjakan((prev) => prev + 1);
    
    setHistory([...history, {
      prompt: currentQ.prompt,
      userAnswer: "Waktu Habis",
      correctAnswer: currentQ.answer,
      isCorrect: false,
      skillId: currentQ.skill_id ?? null,
      questionId: currentQ.id ?? null,
      explain: currentQ.explain || "Tidak ada penjelasan."
    }]);

    if (lives - 1 <= 0) {
      setTimeout(() => setIsGameOver(true), 1500);
    }
  }

  function handleAnswer(option: string) {
    if (selectedAnswer !== null) return;
    if (timerRef.current) clearInterval(timerRef.current);
    
    setSelectedAnswer(option);
    setTotalDikerjakan((prev) => prev + 1);
    
    const isCorrect = option === currentQ.answer;
    if (isCorrect) {
      setScore(score + 1);
    } else {
      setLives((prev) => prev - 1);
      if (lives - 1 <= 0) setTimeout(() => setIsGameOver(true), 1500);
    }

    setHistory([...history, {
      prompt: currentQ.prompt,
      userAnswer: option,
      correctAnswer: currentQ.answer,
      isCorrect: isCorrect,
      skillId: currentQ.skill_id ?? null,
      questionId: currentQ.id ?? null,
      explain: currentQ.explain || "Tidak ada penjelasan."
    }]);
  }

  function nextQuestion() {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setTimeLeft(questions[currentIndex + 1]?.audio ? 45 : 30);
    } else {
      setIsFinished(true);
    }
  }

  if (isGameOver) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-6 mt-10">
        <XCircle size={80} className="mx-auto text-red-500" />
        <h1 className="text-4xl font-bold text-foreground">Yah, Nyawa Habis!</h1>
        <p className="text-xl text-muted-foreground">Skor kamu: <strong>{score}</strong></p>
        <div className="flex justify-center gap-4 mt-8">
          <button onClick={() => router.push('/analytics')} className="bg-muted text-foreground px-6 py-3 rounded-2xl font-bold hover:bg-muted/70 transition">
            Kembali ke Menu
          </button>
          <button onClick={() => window.location.reload()} className="bg-primary text-primary-foreground text-white px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition">
            Coba Lagi 🔄
          </button>
        </div>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="p-8 max-w-3xl mx-auto space-y-6 mt-4">
        <div className="text-center space-y-2">
          <CheckCircle2 size={64} className="mx-auto text-green-500 mb-4" />
          <h1 className="text-4xl font-bold text-green-600">Latihan Selesai! 🎉</h1>
          <p className="text-xl">Siswa: <strong>{studentName}</strong></p>
          <p className="text-2xl">Skor: <strong>{score}</strong> dari {questions.length}</p>
        </div>
        <div className="border rounded-3xl p-6 bg-card mt-8 shadow-sm">
          <h2 className="text-xl font-bold mb-4 border-b pb-2">Rekap Jawaban:</h2>
          <div className="space-y-4">
            {history.map((h, i) => (
              <div key={i} className={`p-4 rounded-2xl border-l-4 ${h.isCorrect ? 'border-l-green-500 bg-green-50' : 'border-l-red-500 bg-red-50'}`}>
                <p className="font-medium mb-2">{i + 1}. {h.prompt}</p>
                <div className="text-sm space-y-1">
                  <p>Jawabanmu: <span className={h.isCorrect ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>{h.userAnswer}</span></p>
                  {!h.isCorrect && <p>Jawaban Benar: <span className="text-green-600 font-bold">{h.correctAnswer}</span></p>}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-center gap-4 mt-8">
          <button onClick={() => router.push('/analytics')} className="bg-muted text-foreground px-6 py-3 rounded-2xl font-bold hover:bg-muted/70 transition">
            Kembali ke Menu
          </button>
        </div>
      </div>
    );
  }

  const options: string[] = currentQ.options_json && currentQ.options_json.length > 0
    ? currentQ.options_json
    : [currentQ.answer, "Pilihan A", "Pilihan B", "Pilihan C"].sort(() => Math.random() - 0.5);
  const answered = selectedAnswer !== null;
  const isRight = selectedAnswer === currentQ.answer;
  const shortOptions = options.every((o) => String(o).length <= 14);
  const vertical = subjectFilter === "Matematika" ? parseVertical(String(currentQ.prompt)) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-3 pb-48 sm:px-4">
      <div className="flex items-center justify-between rounded-2xl bg-card px-3 py-2 shadow-sm">
        <div className="flex gap-1" aria-label="Nyawa">
          {[0, 1, 2].map((i) => (
            <Heart key={i} size={22} className={i < lives ? "fill-red-500 text-red-500" : "text-muted-foreground"} />
          ))}
        </div>
        <div className={`flex items-center gap-1 text-lg font-bold ${timeLeft <= 10 ? "animate-pulse text-red-600" : "text-primary"}`}>
          <Timer size={20} />
          <span>{timeLeft}s</span>
        </div>
        <div className="font-bold text-muted-foreground">
          ⭐ <span className="text-primary">{score}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-2.5 flex-1 rounded-full bg-muted">
          <div className="h-2.5 rounded-full bg-primary transition-all duration-500" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
        </div>
        <span className="text-sm font-bold text-muted-foreground">{currentIndex + 1}/{questions.length}</span>
      </div>

      <div className="rounded-3xl bg-card p-4 shadow-md sm:p-6">
        {currentQ.visual ? <div className="[&_svg]:max-h-32 [&_.text-4xl]:text-3xl"><QuestionVisual visual={currentQ.visual} /></div> : null}
        {currentQ.audio ? <AudioButton key={currentQ.id} text={String(currentQ.audio)} /> : null}
        {vertical ? (
          <div className="mb-4 flex flex-col items-center gap-2 py-1">
            <p className="text-base font-bold text-muted-foreground sm:text-lg">{vertical.title}</p>
            <VerticalSum a={vertical.a} b={vertical.b} op={vertical.op} className="text-5xl" />
          </div>
        ) : (
          <h2 className="mb-4 text-lg font-bold leading-snug text-foreground sm:text-2xl">{currentQ.prompt}</h2>
        )}

        <div className={`grid gap-2 ${shortOptions ? "grid-cols-2" : "sm:grid-cols-2"}`}>
          {options.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            let style = "border-2 border-border bg-card hover:border-primary";
            if (answered) {
              if (opt === currentQ.answer) style = "border-2 border-green-500 bg-green-100 text-green-900";
              else if (opt === selectedAnswer) style = "border-2 border-red-500 bg-red-100 text-red-900";
              else style = "border-2 border-border bg-card opacity-50";
            }
            return (
              <button
                key={idx}
                disabled={answered}
                onClick={() => handleAnswer(opt)}
                className={`flex items-center gap-2 rounded-2xl p-3 text-left text-base font-medium transition active:scale-[0.98] sm:text-lg ${style}`}
              >
                <span className="font-bold text-muted-foreground">{letter}.</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {answered && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3">
          <div className={`mx-auto max-w-2xl rounded-3xl border-t-4 p-4 shadow-2xl ${isRight ? "border-green-500 bg-green-100 text-green-950" : "border-red-500 bg-red-100 text-red-950"}`}>
            <p className="text-lg font-bold">
              {selectedAnswer === "WAKTU_HABIS" ? "⏰ Waktu habis!" : isRight ? "🎉 Jawaban Benar!" : "❌ Belum tepat"}
              {!isRight && <span className="ms-2 text-base font-semibold">Jawaban benar: {currentQ.answer}</span>}
            </p>
            <p className="mt-1 line-clamp-2 text-sm">{currentQ.explain || "Tidak ada penjelasan."}</p>
            {currentQ.audio ? <SpeakPractice target={String(currentQ.audio)} /> : null}
            <FlagButton key={currentQ.id} questionId={String(currentQ.id)} student={studentName} />
            {lives > 0 && (
              <button onClick={nextQuestion} className="mt-3 w-full rounded-full bg-primary py-3 text-lg font-bold text-primary-foreground shadow-[0_4px_0] shadow-primary/50 active:translate-y-0.5">
                {currentIndex + 1 < questions.length ? "Lanjut ➡️" : "Lihat Hasil 🏁"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FlagButton({ questionId, student }: { questionId: string; student: string }) {
  const [state, setState] = useState<"idle" | "done">("idle");
  async function flag() {
    setState("done");
    await supabase.from("question_flags").insert({ question_id: questionId, student_name: student });
  }
  return (
    <button type="button" onClick={flag} disabled={state === "done"} className="mt-2 block text-xs font-medium underline opacity-70 disabled:no-underline">
      {state === "done" ? "Terima kasih, soal ini tidak akan muncul lagi." : "🚩 Soal ini aneh"}
    </button>
  );
}

export default function QuizPage() {
  return <Suspense fallback={<div>Memuat...</div>}><QuizContent /></Suspense>;
}
