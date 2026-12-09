"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function BankSoalPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchQuestions() {
      const { data, error } = await supabase.from("questions").select("*").limit(50);
      if (error) {
        console.error(error);
      } else {
        setQuestions(data || []);
      }
      setLoading(false);
    }
    fetchQuestions();
  }, []);

  if (loading) return <div className="p-8 text-lg">Memuat soal dari Supabase...</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Bank Soal (50 Soal Pertama)</h1>
      
      {questions.length === 0 ? (
        <p className="text-muted-foreground">Belum ada soal yang masuk atau kunci Supabase salah.</p>
      ) : (
        <div className="grid gap-4">
          {questions.map((q, index) => (
            <div key={q.id} className="p-4 border rounded-lg bg-card shadow-sm">
              <p className="font-semibold text-sm text-blue-600 mb-2">{q.subject} - {q.skill_id}</p>
              <p className="mb-2">{index + 1}. {q.prompt}</p>
              <p className="text-sm text-green-600 font-bold">Jawaban: {q.answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}