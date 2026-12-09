"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useSearchParams } from "next/navigation";

export default function LatihanPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [isRetryMode, setIsRetryMode] = useState(false);
  
  const searchParams = useSearchParams();
  const subjectFilter = searchParams.get("subject"); // Menangkap mapel dari katalog

  useEffect(() => {
    async function fetchQuestions() {
      setLoading(true);
      
      // 1. Ambil semua soal (kita ambil 100 soal untuk diacak)
      let query = supabase.from("questions").select("*");
      
      // 2. Jika ada filter mapel, saring berdasarkan mapel
      if (subjectFilter) {
        query = query.ilike("subject", `%${subjectFilter}%`);
      }
      
      const { data, error } = await query.limit(100);
      
      if (!error && data) {
        // 3. ACAK SOAL DI SINI
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        // 4. Ambil 10 soal pertama setelah diacak
        setQuestions(shuffled.slice(0, 10));
      }
      setLoading(false);
    }
    fetchQuestions();
  }, [subjectFilter]);

  if (loading) return <div className="p-8 text-center mt-10">Memuat soal...</div>;
  if (questions.length === 0) return <div className="p-8 text-center mt-10">Belum ada soal untuk mapel ini di database.</div>;

  const currentQ = questions[currentIndex];

  function handleAnswer(option: string) {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(option);
    
    const isCorrect = option === currentQ.answer;
    if (isCorrect) setScore(score + 1);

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
    } else {
      setIsFinished(true);
    }
  }

  function retryWrongQuestions() {
    const wrongPrompts = history.filter(h => !h.isCorrect).map(h => h.prompt);
    const wrongQuestions = questions.filter(q => wrongPrompts.includes(q.prompt));

    setQuestions(wrongQuestions);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setHistory([]);
    setIsFinished(false);
    setIsRetryMode(true);
  }

  function retryAllQuestions() {
    window.location.reload();
  }

  if (isFinished) {
    const wrongCount = history.filter(h => !h.isCorrect).length;

    return (
      <div className="p-8 max-w-3xl mx-auto space-y-6 mt-4">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-green-600">
            {isRetryMode ? "Perbaikan Selesai! 🎉" : "Latihan Selesai! 🎉"}
          </h1>
          <p className="text-2xl">Skor Akhir: <strong>{score}</strong> dari {questions.length}</p>
        </div>

        <div className="border rounded-xl p-6 bg-white mt-8 shadow-sm">
          <h2 className="text-xl font-bold mb-4 border-b pb-2">Rekap Jawaban Kamu:</h2>
          <div className="space-y-4">
            {history.map((h, i) => (
              <div key={i} className={`p-4 rounded-lg border-l-4 ${h.isCorrect ? 'border-l-green-500 bg-green-50' : 'border-l-red-500 bg-red-50'}`}>
                <p className="font-semibold text-sm text-gray-500 mb-1">Soal {i + 1}</p>
                <p className="font-medium mb-2">{h.prompt}</p>
                <div className="text-sm space-y-1">
                  <p>Jawabanmu: <span className={h.isCorrect ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>{h.userAnswer}</span></p>
                  {!h.isCorrect && <p>Jawaban Benar: <span className="text-green-600 font-bold">{h.correctAnswer}</span></p>}
                  <p className="text-gray-500 italic mt-2">💡 Penjelasan: {h.explain}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4 mt-8">
          {wrongCount > 0 && (
            <button onClick={retryWrongQuestions} className="bg-orange-500 text-white px-6 py-3 rounded-lg font-bold hover:bg-orange-600 transition">
              Ulangi Soal yang Salah ({wrongCount} Soal)
            </button>
          )}
          <button onClick={retryAllQuestions} className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition">
            Ulangi Semua Soal
          </button>
        </div>
      </div>
    );
  }

  const options = currentQ.options_json && currentQ.options_json.length > 0 
    ? currentQ.options_json 
    : [currentQ.answer, "Jawaban Palsu 1", "Jawaban Palsu 2", "Jawaban Palsu 3"].sort(() => Math.random() - 0.5);

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6 mt-4">
      <div className="w-full bg-gray-200 rounded-full h-3">
        <div className="bg-blue-600 h-3 rounded-full transition-all duration-300" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}></div>
      </div>

      <div className="flex justify-between font-semibold text-gray-600">
        <span>Soal {currentIndex + 1} dari {questions.length} {subjectFilter ? `(${subjectFilter})` : ''}</span>
        <span>Skor: {score}</span>
      </div>

      <div className="p-8 border rounded-2xl shadow-md bg-white">
        <h2 className="text-2xl font-bold mb-8 text-gray-800">{currentQ.prompt}</h2>
        
        <div className="grid gap-4">
          {options.map((opt: string, i: number) => {
            let btnClass = "w-full text-left h-auto py-4 px-6 text-lg border-2 rounded-xl transition-all duration-200 ";
            
            if (selectedAnswer === null) {
              btnClass += "hover:border-blue-400 hover:bg-blue-50 border-gray-200";
            } else {
              if (opt === currentQ.answer) {
                btnClass += "bg-green-100 border-green-500 text-green-900 font-bold";
              } else if (opt === selectedAnswer) {
                btnClass += "bg-red-100 border-red-500 text-red-900";
              } else {
                btnClass += "border-gray-200 opacity-50";
              }
            }

            return (
              <button
                key={i}
                onClick={() => handleAnswer(opt)}
                disabled={selectedAnswer !== null}
                className={btnClass}
              >
                <span className="font-bold mr-4 text-gray-400">{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            );
          })}
        </div>

        {selectedAnswer !== null && (
          <div className={`mt-8 p-5 rounded-xl border-l-4 animate-in fade-in slide-in-from-bottom-2 ${selectedAnswer === currentQ.answer ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}>
            <h3 className={`font-bold text-lg mb-2 ${selectedAnswer === currentQ.answer ? 'text-green-700' : 'text-red-700'}`}>
              {selectedAnswer === currentQ.answer ? '🎉 Hebat, Jawabanmu Benar!' : '💡 Belum Tepat'}
            </h3>
            <p className="text-gray-700">
              {selectedAnswer !== currentQ.answer && <span className="font-semibold block mb-1">Jawaban yang benar: {currentQ.answer}</span>}
              {currentQ.explain || "Tidak ada penjelasan tambahan."}
            </p>
            
            <button 
              onClick={nextQuestion}
              className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition"
            >
              {currentIndex + 1 === questions.length ? 'Lihat Hasil Akhir ➡️' : 'Lanjut ke Soal Berikutnya ➡️'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
