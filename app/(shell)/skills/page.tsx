"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Loader2 } from "lucide-react";

const KID_COLORS = ["var(--kid-pink)", "var(--kid-blue)", "var(--kid-green)", "var(--kid-yellow)", "var(--kid-purple)", "var(--kid-orange)"];
const SUBJECT_EMOJI: Record<string, string> = {
  "Matematika": "🔢", "Bahasa Indonesia": "📖", "English": "🔤", "IPAS": "🔬", "Pendidikan Pancasila": "🦅", "Seni & Budaya": "🎨",
};

export default function SkillsPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSkills() {
      const { data, error } = await supabase
        .from("skills")
        .select("*")
        .order("subject", { ascending: true });
      
      if (!error && data) setSkills(data);
      setLoading(false);
    }
    fetchSkills();
  }, []);

  // Kelompokkan berdasarkan Mapel
  const groupedSkills = skills.reduce((acc: any, skill: any) => {
    if (!acc[skill.subject]) acc[skill.subject] = [];
    acc[skill.subject].push(skill);
    return acc;
  }, {});

  if (loading) return <div className="p-8 flex justify-center mt-10"><Loader2 className="animate-spin" size={32} /></div>;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 mt-4">
      <div>
        <h1 className="text-3xl font-bold text-foreground">🧩 Katalog Keterampilan</h1>
        <p className="text-muted-foreground mt-2">Daftar mata pelajaran dan indikator (diambil langsung dari database).</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Object.keys(groupedSkills).map((subject, idx) => (
          <div key={subject} className="bg-card rounded-3xl p-6 border-t-8" style={{ borderTopColor: KID_COLORS[idx % KID_COLORS.length] }}>
            <div className="flex items-center gap-3 mb-4 border-b pb-3">
              <div className="text-3xl" aria-hidden="true">{SUBJECT_EMOJI[subject] ?? "📘"}</div>
              <h2 className="text-xl font-bold text-foreground">{subject}</h2>
            </div>
            <ul className="space-y-2">
              {groupedSkills[subject].map((skill: any) => (
                <li key={skill.skill_id} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="font-mono text-xs bg-muted px-2 py-1 rounded text-muted-foreground mt-0.5">{skill.skill_id}</span>
                  <span>{skill.name}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
