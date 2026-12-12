"use client";

import { useState } from "react";

type Visual = Record<string, any>;

function parseVisual(raw: unknown): Visual | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return typeof raw === "object" ? (raw as Visual) : null;
}

function Fraction({ v }: { v: Visual }) {
  const parts = Number(v.parts) || 1;
  const shaded = Number(v.shadedIndex) || 0;
  const fill = (i: number) => (i === shaded ? "#2f80ed" : "#ffffff");
  if (v.shape === "rect") {
    const w = 100 / parts;
    return (
      <svg viewBox="0 0 120 100" className="h-32 w-40" role="img" aria-label="Persegi yang dibagi sama besar">
        {Array.from({ length: parts }, (_, i) => (
          <rect key={i} x={10 + i * w} y={20} width={w} height={60} fill={parts === 1 ? "#2f80ed" : fill(i)} stroke="#143a63" strokeWidth={3} />
        ))}
      </svg>
    );
  }
  if (parts === 1) {
    return (
      <svg viewBox="0 0 120 120" className="h-36 w-36" role="img" aria-label="Lingkaran utuh berwarna biru">
        <circle cx={60} cy={60} r={50} fill="#2f80ed" stroke="#143a63" strokeWidth={3} />
      </svg>
    );
  }
  const slice = (2 * Math.PI) / parts;
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36" role="img" aria-label="Lingkaran yang dibagi sama besar">
      {Array.from({ length: parts }, (_, i) => {
        const a1 = -Math.PI / 2 + i * slice;
        const a2 = a1 + slice;
        const x1 = 60 + 50 * Math.cos(a1);
        const y1 = 60 + 50 * Math.sin(a1);
        const x2 = 60 + 50 * Math.cos(a2);
        const y2 = 60 + 50 * Math.sin(a2);
        return <path key={i} d={`M60 60 L${x1} ${y1} A50 50 0 0 1 ${x2} ${y2} Z`} fill={fill(i)} stroke="#143a63" strokeWidth={3} />;
      })}
    </svg>
  );
}

function Clock({ v }: { v: Visual }) {
  const h = Number(v.h) % 12;
  const hand = (len: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x2: 100 + len * Math.sin(a), y2: 100 - len * Math.cos(a) };
  };
  const hourHand = hand(50, h * 30);
  const minuteHand = hand(72, 0);
  return (
    <svg viewBox="0 0 200 200" className="h-44 w-44" role="img" aria-label="Jam dinding dengan jarum">
      <circle cx={100} cy={100} r={92} fill="#fff" stroke="#143a63" strokeWidth={5} />
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * 30 * Math.PI) / 180;
        return (
          <text key={n} x={100 + 72 * Math.sin(a)} y={100 - 72 * Math.cos(a) + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill="#143a63">
            {n}
          </text>
        );
      })}
      <line x1={100} y1={100} {...minuteHand} stroke="#ef476f" strokeWidth={5} strokeLinecap="round" />
      <line x1={100} y1={100} {...hourHand} stroke="#143a63" strokeWidth={8} strokeLinecap="round" />
      <circle cx={100} cy={100} r={7} fill="#143a63" />
    </svg>
  );
}

function Shape({ v }: { v: Visual }) {
  const color = typeof v.color === "string" ? v.color : "#2f80ed";
  const common = { fill: color, stroke: "#143a63", strokeWidth: 4 };
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36" role="img" aria-label="Sebuah bangun datar">
      {v.name === "segitiga" && <polygon points="60,12 112,102 8,102" {...common} />}
      {v.name === "persegi" && <rect x={20} y={20} width={80} height={80} {...common} />}
      {v.name === "persegi panjang" && <rect x={8} y={32} width={104} height={56} {...common} />}
      {v.name === "lingkaran" && <circle cx={60} cy={60} r={48} {...common} />}
    </svg>
  );
}

export function QuestionVisual({ visual }: { visual: unknown }) {
  const v = parseVisual(visual);
  if (!v) return null;
  let body: React.ReactNode = null;
  if (v.t === "image" && typeof v.src === "string") {
    body = <img src={v.src} alt={String(v.alt ?? "Gambar soal")} className="max-h-48 rounded-2xl" />;
  } else if (v.t === "count") {
    body = (
      <div className="flex max-w-md flex-wrap justify-center gap-2 text-4xl" role="img" aria-label={"Gambar " + v.n + " benda"}>
        {Array.from({ length: Number(v.n) || 0 }, (_, i) => (
          <span key={i}>{v.emoji}</span>
        ))}
      </div>
    );
  } else if (v.t === "emoji") {
    body = <div className="text-8xl" role="img" aria-label="Gambar benda">{v.emoji}</div>;
  } else if (v.t === "fraction") {
    body = <Fraction v={v} />;
  } else if (v.t === "clock") {
    body = <Clock v={v} />;
  } else if (v.t === "shape") {
    body = <Shape v={v} />;
  } else if (v.t === "pattern") {
    const items: string[] = Array.isArray(v.items) ? v.items : [];
    body = (
      <div className="flex flex-wrap items-center justify-center gap-3 text-4xl">
        {items.map((it, i) => (
          <span key={i}>{it}</span>
        ))}
        <span className="flex size-12 items-center justify-center rounded-2xl border-4 border-dashed border-primary text-2xl font-bold">?</span>
      </div>
    );
  } else if (v.t === "pictogram") {
    const rows: Array<{ emoji: string; label: string; n: number }> = Array.isArray(v.items) ? v.items : [];
    body = (
      <div className="w-full max-w-md space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 rounded-2xl bg-muted p-2">
            <span className="w-24 text-sm font-bold">{r.label}</span>
            <span className="flex flex-wrap gap-1 text-2xl">
              {Array.from({ length: r.n }, (_, i) => (
                <span key={i}>{r.emoji}</span>
              ))}
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (!body) return null;
  return <div className="mb-6 flex justify-center rounded-3xl bg-muted/60 p-4">{body}</div>;
}

/** Tombol suara: membacakan teks bahasa Inggris dengan pelan, maksimal 2 kali per soal. */
export function AudioButton({ text, maxPlays = 2 }: { text: string; maxPlays?: number }) {
  const [plays, setPlays] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const isUrl = /^https?:\/\//i.test(text);
  const supported = isUrl || (typeof window !== "undefined" && "speechSynthesis" in window);

  function play() {
    if (!supported || plays >= maxPlays) return;
    if (isUrl) {
      const clip = new Audio(text);
      clip.onended = () => setSpeaking(false);
      clip.onerror = () => setSpeaking(false);
      setSpeaking(true);
      setPlays((p) => p + 1);
      clip.play().catch(() => setSpeaking(false));
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.7;
    const voice = synth.getVoices().find((x) => x.lang.toLowerCase().startsWith("en"));
    if (voice) utter.voice = voice;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    setPlays((p) => p + 1);
    synth.speak(utter);
  }

  if (!supported) {
    return <p className="mb-4 rounded-2xl bg-amber-100 p-3 text-amber-800">Suara tidak tersedia di browser ini. Coba pakai Google Chrome.</p>;
  }
  const left = maxPlays - plays;
  return (
    <div className="mb-6 flex justify-center">
      <button
        type="button"
        onClick={play}
        disabled={left <= 0 || speaking}
        className="flex items-center gap-3 rounded-full bg-primary px-8 py-4 text-lg font-bold text-primary-foreground shadow-[0_6px_0] shadow-primary/50 transition hover:-translate-y-0.5 disabled:opacity-50"
      >
        <span className="text-2xl" aria-hidden="true">{speaking ? "🔊" : "🔈"}</span>
        {left > 0 ? "Dengarkan (sisa " + left + "x)" : "Suara sudah dua kali"}
      </button>
    </div>
  );
}

/** Latihan mengucapkan (tanpa nilai): mikrofon mendengar anak, lalu dibandingkan dengan kata target. */
export function SpeakPractice({ target }: { target: string }) {
  const [heard, setHeard] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const Recognition: any = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
  if (!Recognition || /^https?:\/\//i.test(target)) return null;

  const clean = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();

  function start() {
    const rec = new Recognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.onresult = (e: any) => {
      const alts: string[] = Array.from(e.results[0] as ArrayLike<any>).map((a: any) => String(a.transcript));
      setHeard(alts.join(" | "));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setHeard("");
    };
    setHeard(null);
    setListening(true);
    rec.start();
  }

  let verdict = "";
  if (heard !== null) {
    const goal = clean(target);
    const alts = heard.split(" | ").map(clean);
    if (alts.includes(goal)) verdict = "✅ Bagus sekali!";
    else if (heard === "") verdict = "Tidak terdengar. Coba lagi ya.";
    else if (alts.some((a) => goal.split(" ").filter((w) => a.split(" ").includes(w)).length >= Math.ceil(goal.split(" ").length / 2))) verdict = "👍 Hampir benar!";
    else verdict = "🔁 Ayo coba lagi.";
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <button type="button" onClick={start} disabled={listening} className="rounded-full bg-secondary px-4 py-1 font-bold text-secondary-foreground disabled:opacity-60">
        {listening ? "🎤 Mendengarkan..." : "🎤 Ucapkan: " + target}
      </button>
      {heard !== null && <span className="font-medium">{verdict}</span>}
    </div>
  );
}

/** Soal hitung bersusun ke bawah seperti di buku tulis. */
export function VerticalSum({ a, b, op, className = "text-4xl" }: { a: number; b: number; op: "+" | "-"; className?: string }) {
  return (
    <div
      className={"inline-grid grid-cols-[auto_auto] items-center gap-x-3 font-mono font-bold tabular-nums leading-tight " + className}
      role="img"
      aria-label={a + (op === "+" ? " ditambah " : " dikurangi ") + b}
    >
      <span />
      <span className="text-right">{a}</span>
      <span>{op === "+" ? "+" : "−"}</span>
      <span className="text-right">{b}</span>
      <span className="col-span-2 mt-1 border-t-4 border-current" />
    </div>
  );
}
