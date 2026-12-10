"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useSearchParams, useRouter } from "next/navigation";
import { Heart, Timer, XCircle, CheckCircle2 } from "lucide-react";
import { AudioButton, QuestionVisual } from "@/components/kid/question-media";
import { dedupeByPrompt, isGoodQuestion, parseOptions, pickFresh, shuffle } from "@/lib/question-pool";

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const subjectFilter = searchParams.get("subject") || "Matematika";
  const limitCount = parseInt(searchParams.get("count") || "10");
  const studentName = searchParams.get("student") || "Siswa";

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

      // Ingat soal yang sudah pernah muncul di perangkat ini.
      const storeKey = "banafsha-seen:" + studentName + ":" + subjectFilter;
      let seen: string[] = [];
      try {
        seen = JSON.parse(localStorage.getItem(storeKey) || "[]");
      } catch {
        seen = [];
      }

      const result = pickFresh(pool, limitCount, seen);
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
  }, [subjectFilter, limitCount]);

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

  const options = currentQ.options_json && currentQ.options_json.length > 0 
    ? currentQ.options_json 
    : [currentQ.answer, "Pilihan A", "Pilihan B", "Pilihan C"].sort(() => Math.random() - 0.5);

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6 mt-4">
      <div className="flex justify-between items-center bg-card p-4 rounded-3xl shadow-sm border">
        <div className="flex items-center gap-2">
          <span className="font-bold text-muted-foreground">Nyawa:</span>
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <Heart key={i} size={24} className={i < lives ? "fill-red-500 text-red-500" : "text-muted-foreground"} />
            ))}
          </div>
        </div>
        
        <div className={`flex items-center gap-2 font-bold text-xl ${timeLeft <= 10 ? 'text-red-600 animate-pulse' : 'text-primary'}`}>
          <Timer size={24} />
          <span>{timeLeft}s</span>
        </div>

        <div className="font-bold text-muted-foreground">
          Skor: <span className="text-primary">{score}</span>
        </div>
      </div>

      <div className="w-full bg-muted rounded-full h-3">
        <div className="bg-primary text-primary-foreground h-3 rounded-full transition-all" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}></div>
      </div>

      <div className="flex justify-between font-semibold text-muted-foreground">
        <span>Soal {currentIndex + 1} dari {questions.length} ({subjectFilter})</span>
      </div>

      <div className="p-8 border rounded-2xl shadow-md bg-card">
        {currentQ.visual ? <QuestionVisual visual={currentQ.visual} /> : null}
        {currentQ.audio ? <AudioButton key={currentQ.id} text={String(currentQ.audio)} /> : null}
        <h2 className="text-2xl font-bold mb-8 text-foreground">{currentQ.prompt}</h2>
        
        <div className="grid gap-4">
          {options.map((opt: string, i: number) => {
            let btnClass = "w-full text-left h-auto py-4 px-6 text-lg border-2 rounded-3xl transition-all ";
            if (selectedAnswer === null) btnClass += "hover:border-primary border-border";
            else {
              if (opt === currentQ.answer) btnClass += "bg-green-100 border-green-500 text-green-900 font-bold";
              else if (opt === selectedAnswer) btnClass += "bg-red-100 border-red-500 text-red-900";
              else btnClass += "border-border opacity-50";
            }

            return (
              <button key={i} onClick={() => handleAnswer(opt)} disabled={selectedAnswer !== null} className={btnClass}>
                <span className="font-bold mr-4 text-muted-foreground">{String.fromCharCode(65 + i)}.</span>{opt}
              </button>
            );
          })}
        </div>

        {selectedAnswer !== null && (
          <div className={`mt-8 p-5 rounded-3xl border-l-4 ${selectedAnswer === currentQ.answer ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}>
            <h3 className={`font-bold text-lg mb-2 ${selectedAnswer === currentQ.answer ? 'text-green-700' : 'text-red-700'}`}>
              {selectedAnswer === "WAKTU_HABIS" ? "⏰ Waktu Habis!" : (selectedAnswer === currentQ.answer ? '🎉 Jawaban Benar!' : '💡 Belum Tepat')}
            </h3>
            <p className="text-foreground">
              {selectedAnswer !== currentQ.answer && <span className="font-semibold block mb-1">Jawaban yang benar: {currentQ.answer}</span>}
              {currentQ.explain || "Tidak ada penjelasan."}
            </p>
            
            {lives > 0 && (
              <button onClick={nextQuestion} className="mt-4 bg-primary text-primary-foreground text-white px-6 py-2 rounded-2xl font-bold hover:opacity-90">
                {currentIndex + 1 === questions.length ? 'Lihat Hasil ➡️' : 'Soal Berikutnya ➡️'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuizPage() {
  return <Suspense fallback={<div>Memuat...</div>}><QuizContent /></Suspense>;
}
