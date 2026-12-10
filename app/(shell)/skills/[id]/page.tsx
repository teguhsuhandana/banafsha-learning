"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, PlayCircle } from "lucide-react";

const TOPICS: Record<string, { name: string; topics: string[] }> = {
  matematika: { name: "Matematika", topics: ["Penjumlahan & Pengurangan", "Nilai Tempat", "Bangun Datar", "Pecahan 1/2 & 1/4"] },
  "bahasa-indonesia": { name: "Bahasa Indonesia", topics: ["Membaca & Kosakata", "Tanda Baca", "Suku Kata", "Menulis Kalimat"] },
  "bahasa-inggris": { name: "Bahasa Inggris", topics: ["Colors & Numbers", "My Family", "My School", "Food & Daily Life"] },
  ipas: { name: "IPAS (Sains)", topics: ["Siklus Hidup Hewan", "Kebersihan Lingkungan", "Bagian Tumbuhan"] },
  pancasila: { name: "Pendidikan Pancasila", topics: ["Simbol Sila Pancasila", "Aturan di Rumah", "Hidup Rukun"] },
  seni: { name: "Seni & Budaya", topics: ["Warna Primer", "Irama Sederhana", "Karya Seni 2D"] },
};

export default function DetailMapel() {
  const params = useParams();
  const id = params.id as string;
  const data = TOPICS[id] || { name: "Mata Pelajaran", topics: ["Topik belum tersedia"] };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6 mt-4">
      <Link href="/skills" className="text-sm text-primary flex items-center gap-1 hover:underline mb-4">
        <ArrowLeft size={16} /> Kembali ke Katalog
      </Link>
      
      <h1 className="text-3xl font-bold text-foreground">{data.name}</h1>
      <p className="text-muted-foreground">Pilih topik di bawah ini untuk mulai berlatih.</p>

      <div className="grid gap-4 mt-8">
        {data.topics.map((topic, index) => (
          <div key={index} className="p-6 bg-card border rounded-3xl shadow-sm flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-foreground">{topic}</h3>
              <p className="text-sm text-muted-foreground">Tersedia soal latihan interaktif</p>
            </div>
            <Link href={`/analytics`}>
              <button className="bg-primary text-primary-foreground text-white px-4 py-2 rounded-2xl font-semibold hover:opacity-90 transition flex items-center gap-2">
                <PlayCircle size={18} /> Mulai Latihan
              </button>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
