"use client";

import { BookOpen, Calculator, Globe, Leaf, Music, ShieldCheck } from "lucide-react";
import Link from "next/link";

const SUBJECTS = [
  { id: "matematika", name: "Matematika", icon: Calculator, color: "bg-blue-100 text-blue-600", desc: "Bilangan, Penjumlahan, Pengurangan, Bangun Datar" },
  { id: "bahasa-indonesia", name: "Bahasa Indonesia", icon: BookOpen, color: "bg-orange-100 text-orange-600", desc: "Membaca, Kosakata, Tanda Baca, Suku Kata" },
  { id: "bahasa-inggris", name: "Bahasa Inggris", icon: Globe, color: "bg-green-100 text-green-600", desc: "Colors, Family, School, Food" },
  { id: "ipas", name: "IPAS (Sains)", icon: Leaf, color: "bg-emerald-100 text-emerald-600", desc: "Siklus Hidup, Kebersihan Lingkungan" },
  { id: "pancasila", name: "Pendidikan Pancasila", icon: ShieldCheck, color: "bg-red-100 text-red-600", desc: "Simbol Sila, Aturan di Rumah & Sekolah" },
  { id: "seni", name: "Seni & Budaya", icon: Music, color: "bg-purple-100 text-purple-600", desc: "Warna Primer, Irama, Karya Seni" },
];

export default function SkillsPage() {
  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6 mt-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Katalog Keterampilan</h1>
        <p className="text-gray-500 mt-2">Pilih mata pelajaran untuk mulai belajar sesuai Kurikulum Merdeka Kelas 2 SD.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {SUBJECTS.map((sub) => (
          <Link href={`/skills/${sub.id}`} key={sub.id}>
            <div className="p-6 bg-white border rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer h-full flex flex-col">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${sub.color}`}>
                <sub.icon size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-800">{sub.name}</h3>
              <p className="text-sm text-gray-500 mt-2 flex-grow">{sub.desc}</p>
              <div className="mt-4 text-sm font-semibold text-blue-600 flex items-center gap-1">
                Lihat Materi &rarr;
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
