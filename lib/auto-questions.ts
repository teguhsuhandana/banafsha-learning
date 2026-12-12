// Pembuat soal bergambar dan soal audio SECARA OTOMATIS oleh kode (bukan AI),
// jadi kunci jawabannya pasti benar. Kosakata English dibatasi pada Key Words buku Kelas III.

import { questionKey, shuffle } from "./question-pool";

export type AutoQuestion = {
  subject: string;
  skill_id: string;
  difficulty: string;
  prompt: string;
  options: string[];
  answer: string;
  explain: string;
  audio?: string;
  visual?: Record<string, unknown>;
};

export type AutoKind = { id: string; subject: "Matematika" | "English"; label: string };

export const AUTO_KINDS: AutoKind[] = [
  { id: "place", subject: "Matematika", label: "Nilai tempat: puluhan dan satuan" },
  { id: "place3", subject: "Matematika", label: "Nilai tempat: ratusan (pengayaan, sampai 999)" },
  { id: "compare", subject: "Matematika", label: "Membandingkan bilangan (<, >, =)" },
  { id: "order", subject: "Matematika", label: "Mengurutkan bilangan" },
  { id: "add20", subject: "Matematika", label: "Tambah sampai 20 (sesuai buku)" },
  { id: "sub20", subject: "Matematika", label: "Kurang sampai 20 (sesuai buku)" },
  { id: "story20", subject: "Matematika", label: "Soal cerita tambah/kurang sampai 20" },
  { id: "mul", subject: "Matematika", label: "Perkalian 1, 2, 3 (tambahan di luar buku)" },
  { id: "mulrepeat", subject: "Matematika", label: "Penjumlahan berulang (menuju perkalian)" },
  { id: "mulstory", subject: "Matematika", label: "Soal cerita perkalian 1, 2, 3" },
  { id: "count", subject: "Matematika", label: "Menghitung benda pada gambar" },
  { id: "fraction", subject: "Matematika", label: "Pecahan 1/2 dan 1/4 (gambar)" },
  { id: "clock", subject: "Matematika", label: "Membaca jam tepat (gambar)" },
  { id: "pattern", subject: "Matematika", label: "Pola gambar" },
  { id: "shape", subject: "Matematika", label: "Mengenal bangun datar (gambar)" },
  { id: "pictogram", subject: "Matematika", label: "Diagram gambar (piktogram)" },
  { id: "eng_count", subject: "English", label: "How many...? (gambar, angka 1-10)" },
  { id: "eng_color", subject: "English", label: "What color is this? (gambar, warna dasar)" },
  { id: "eng_listen_number", subject: "English", label: "Audio: dengar angka 1-10" },
  { id: "eng_listen_word", subject: "English", label: "Audio: dengar kata" },
  { id: "eng_listen_spelling", subject: "English", label: "Audio: pilih tulisan yang benar" },
  { id: "eng_listen_expression", subject: "English", label: "Audio: dengar pertanyaan, pilih jawaban" },
];

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const int = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

function near(n: number, min: number, max: number, total: number): number[] {
  const pool: number[] = [];
  for (let d = -3; d <= 3; d++) {
    const v = n + d;
    if (d !== 0 && v >= min && v <= max) pool.push(v);
  }
  return shuffle([n, ...shuffle(pool).slice(0, total - 1)]);
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

const THINGS: Array<[string, string, string]> = [
  ["🍎", "apel", "apples"], ["⭐", "bintang", "stars"], ["🐟", "ikan", "fish"], ["🎈", "balon", "balloons"],
  ["🍌", "pisang", "bananas"], ["🚗", "mobil", "cars"], ["🌸", "bunga", "flowers"], ["🐥", "anak ayam", "chicks"],
];

// Level pemula (kelas 2): hanya Bab 1-2 dan benda kelas dari buku Kelas III, ditambah warna dasar.
const FAMILY = ["brother", "father", "grandmother", "mother", "sister"];
const CLASSROOM = ["desk", "whiteboard", "pencil", "eraser"];
const COLORS: Array<[string, string]> = [["red", "#ef476f"], ["blue", "#2f80ed"], ["yellow", "#ffd93d"], ["green", "#4caf50"]];
const SPELL_WORDS = [...FAMILY, ...CLASSROOM, "red", "blue", "yellow", "green"];
const NAMES = ["Budi", "Sari", "Dimas", "Ani", "Rafi", "Tika"];
const ITEMS = ["kelereng", "apel", "buku", "permen", "balon", "pensil", "stiker"];

const PAIRS: Array<{ group: string; q: string; a: string }> = [
  { group: "name", q: "What is your name?", a: "My name is Bara." },
  { group: "age", q: "How old are you?", a: "I am eight years old." },
  { group: "from", q: "Where are you from?", a: "I am from Malang." },
  { group: "where", q: "Where is the pencil?", a: "It is in the pencil case." },
  { group: "this", q: "What is this?", a: "This is a desk." },
  { group: "who", q: "Who is she?", a: "She is my mother." },
];

function misspell(word: string): string[] {
  const out = new Set<string>();
  const letters = word.split("");
  for (let tries = 0; tries < 40 && out.size < 2; tries++) {
    const i = int(1, letters.length - 2);
    const copy = [...letters];
    const mode = int(0, 2);
    if (mode === 0 && copy[i] !== copy[i + 1]) [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
    else if (mode === 1) copy.splice(i, 0, copy[i]);
    else if (mode === 2) copy.splice(i, 1);
    const w = copy.join("");
    if (w !== word && w.length > 2) out.add(w);
  }
  return [...out];
}

const WADAH = ["kantong", "kotak", "piring", "keranjang"];

function rep(n: number, times: number): string {
  return Array.from({ length: times }, () => String(n)).join(" + ");
}

/** Ambil 3 pilihan berbeda: jawaban benar + pengecoh (yang sama atau kembar dibuang). */
function three(correct: string, distractors: string[]): string[] | null {
  const list = [correct, ...distractors.filter((d, i, a) => d !== correct && a.indexOf(d) === i)];
  return list.length >= 3 ? shuffle(list.slice(0, 3)) : null;
}

function make(kind: string): AutoQuestion | null {
  switch (kind) {
    case "place": {
      const n = int(11, 99);
      const t = Math.floor(n / 10);
      const u = n % 10;
      const v = pick([0, 1, 2]);
      if (v === 0) {
        const answer = t + " puluhan dan " + u + " satuan";
        const options = three(answer, [u + " puluhan dan " + t + " satuan", t + " puluhan dan " + ((u + 1) % 10) + " satuan", ((t % 9) + 1) + " puluhan dan " + u + " satuan"]);
        if (!options) return null;
        return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Mudah", prompt: "Bilangan " + n + " terdiri dari...", options, answer, explain: n + " = " + t + " puluhan dan " + u + " satuan." };
      }
      if (v === 1) {
        const options = three(String(n), [String(u * 10 + t), String(n + 1), String(n - 1)]);
        if (!options) return null;
        return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Sedang", prompt: t + " puluhan dan " + u + " satuan sama dengan bilangan...", options, answer: String(n), explain: t + " puluhan = " + t * 10 + ", ditambah " + u + " satuan = " + n + "." };
      }
      if (t === u) return null;
      const tens = Math.random() < 0.5;
      const digit = tens ? t : u;
      if (!tens && u === 0) return null;
      const answer = tens ? String(t * 10) : String(u);
      const options = three(answer, tens ? [String(t), String(u), String(t * 10 + 1)] : [String(u * 10), String(t), String(t * 10)]);
      if (!options) return null;
      return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Sedang", prompt: "Nilai angka " + digit + " pada bilangan " + n + " adalah...", options, answer, explain: "Angka " + digit + " pada " + n + " ada di tempat " + (tens ? "puluhan, jadi nilainya " + t * 10 : "satuan, jadi nilainya " + u) + "." };
    }
    case "place3": {
      const h = int(1, 9);
      const t = int(0, 9);
      const u = int(0, 9);
      if (h === t || t === u || h === u) return null;
      const n = h * 100 + t * 10 + u;
      const v = pick([0, 1, 2, 3]);
      if (v === 0) {
        const answer = h + " ratusan, " + t + " puluhan, " + u + " satuan";
        const options = three(answer, [t + " ratusan, " + h + " puluhan, " + u + " satuan", h + " ratusan, " + u + " puluhan, " + t + " satuan", u + " ratusan, " + t + " puluhan, " + h + " satuan"]);
        if (!options) return null;
        return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Sedang", prompt: "Bilangan " + n + " terdiri dari...", options, answer, explain: n + " = " + h + " ratusan, " + t + " puluhan, dan " + u + " satuan." };
      }
      if (v === 1) {
        const options = three(String(n), [String(t * 100 + h * 10 + u), String(u * 100 + t * 10 + h), String(h * 100 + u * 10 + t)]);
        if (!options) return null;
        return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Sedang", prompt: h + " ratusan, " + t + " puluhan, dan " + u + " satuan sama dengan bilangan...", options, answer: String(n), explain: h * 100 + " + " + t * 10 + " + " + u + " = " + n + "." };
      }
      if (v === 2) {
        const options = three(String(h), [String(t), String(u), String(h * 100)]);
        if (!options) return null;
        return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Mudah", prompt: "Pada bilangan " + n + ", angka yang menempati nilai ratusan adalah...", options, answer: String(h), explain: "Angka paling kiri pada " + n + " adalah " + h + " dan menempati tempat ratusan." };
      }
      const place = pick([0, 1, 2]);
      const digit = place === 0 ? h : place === 1 ? t : u;
      if (digit === 0) return null;
      const value = place === 0 ? h * 100 : place === 1 ? t * 10 : u;
      const options = three(String(value), place === 0 ? [String(h), String(h * 10), String(t * 10)] : place === 1 ? [String(t), String(t * 100), String(h * 100)] : [String(u * 10), String(u * 100), String(t)]);
      if (!options) return null;
      return { subject: "Matematika", skill_id: "MTH-02", difficulty: "Sedang", prompt: "Nilai angka " + digit + " pada bilangan " + n + " adalah...", options, answer: String(value), explain: "Angka " + digit + " pada " + n + " ada di tempat " + (place === 0 ? "ratusan" : place === 1 ? "puluhan" : "satuan") + ", jadi nilainya " + value + "." };
    }
    case "compare": {
      const v = pick([0, 1, 2]);
      if (v === 2) {
        const a = int(10, 99);
        const b = int(10, 99);
        if (a === b) return null;
        const answer = a < b ? "<" : ">";
        return { subject: "Matematika", skill_id: "MTH-03", difficulty: "Mudah", prompt: "Tanda yang tepat untuk " + a + " ... " + b + " adalah", options: shuffle(["<", ">", "="]), answer, explain: a + " " + (a < b ? "lebih kecil dari" : "lebih besar dari") + " " + b + ", jadi tandanya " + answer + "." };
      }
      const nums = shuffle(Array.from({ length: 90 }, (_, i) => i + 10)).slice(0, 3);
      const target = v === 0 ? Math.max(...nums) : Math.min(...nums);
      return { subject: "Matematika", skill_id: "MTH-03", difficulty: "Mudah", prompt: "Dari bilangan " + nums.join(", ") + ", manakah yang paling " + (v === 0 ? "besar" : "kecil") + "?", options: nums.map(String), answer: String(target), explain: "Bilangan yang paling " + (v === 0 ? "besar" : "kecil") + " adalah " + target + "." };
    }
    case "order": {
      const nums = shuffle(Array.from({ length: 90 }, (_, i) => i + 10)).slice(0, 3);
      const asc = [...nums].sort((x, y) => x - y);
      const desc = [...asc].reverse();
      const mixed = [asc[1], asc[0], asc[2]];
      return { subject: "Matematika", skill_id: "MTH-03", difficulty: "Sedang", prompt: "Bilangan " + nums.join(", ") + " diurutkan dari yang terkecil menjadi...", options: shuffle([asc.join(", "), desc.join(", "), mixed.join(", ")]), answer: asc.join(", "), explain: "Urutan dari terkecil: " + asc.join(", ") + "." };
    }
    case "mul": {
      const t = pick([1, 2, 3]);
      const b = int(1, 10);
      const [x, y] = pick([[t, b], [b, t]]);
      const r = t * b;
      return {
        subject: "Matematika", skill_id: "MTH-13", difficulty: t === 1 || b <= 5 ? "Mudah" : "Sedang",
        prompt: "Hitung: " + x + " × " + y + " = ...",
        options: near(r, 0, 30, 3).map(String), answer: String(r),
        explain: x + " × " + y + " = " + r + ". Perkalian adalah penjumlahan berulang.",
      };
    }
    case "mulrepeat": {
      const t = int(2, 3);
      const b = int(3, 6);
      const right = rep(t, b);
      return {
        subject: "Matematika", skill_id: "MTH-13", difficulty: "Sedang",
        prompt: "Ada " + b + " piring. Tiap piring berisi " + t + " kue. Penjumlahan berulang yang cocok adalah...",
        options: shuffle([right, rep(t, b - 1), rep(t, b + 1)]), answer: right,
        explain: "Ada " + b + " piring dan tiap piring berisi " + t + ", jadi " + t + " ditambahkan " + b + " kali: " + right + " = " + t * b + ".",
      };
    }
    case "mulstory": {
      const n = pick(NAMES);
      const item = pick(ITEMS);
      const wadah = pick(WADAH);
      const small = int(2, 3);
      const big = int(2, 10);
      const [groups, each] = Math.random() < 0.5 ? [small, big] : [big, small];
      const r = groups * each;
      return {
        subject: "Matematika", skill_id: "MTH-13", difficulty: r <= 12 ? "Mudah" : "Sedang",
        prompt: n + " punya " + groups + " " + wadah + ". Setiap " + wadah + " berisi " + each + " " + item + ". Ada berapa " + item + " semuanya?",
        options: near(r, 0, 30, 3).map(String), answer: String(r),
        explain: groups + " × " + each + " = " + r + ". Atau " + each + " ditambah berulang " + groups + " kali.",
      };
    }
    case "add20": {
      const a = int(1, 19);
      const b = int(1, 20 - a);
      const r = a + b;
      return {
        subject: "Matematika", skill_id: "MTH-04", difficulty: r <= 10 ? "Mudah" : "Sedang",
        prompt: "Hitung: " + a + " + " + b + " = ...",
        options: near(r, 0, 20, 3).map(String), answer: String(r),
        explain: a + " + " + b + " = " + r + ". Coba hitung maju mulai dari " + a + ".",
      };
    }
    case "sub20": {
      const a = int(2, 20);
      const b = int(1, a - 1);
      const r = a - b;
      return {
        subject: "Matematika", skill_id: "MTH-06", difficulty: a <= 10 ? "Mudah" : "Sedang",
        prompt: "Hitung: " + a + " - " + b + " = ...",
        options: near(r, 0, 20, 3).map(String), answer: String(r),
        explain: a + " - " + b + " = " + r + ". Coba hitung mundur mulai dari " + a + ".",
      };
    }
    case "story20": {
      const [n1, n2] = shuffle(NAMES);
      const item = pick(ITEMS);
      const type = pick(["tambah", "kurang", "lebih", "selisih"]);
      if (type === "tambah") {
        const a = int(2, 14), b = int(1, 20 - a), r = a + b;
        return { subject: "Matematika", skill_id: "MTH-12", difficulty: "Mudah", prompt: n1 + " punya " + a + " " + item + ". Ibu memberi " + b + " " + item + " lagi. Berapa " + item + " " + n1 + " sekarang?", options: near(r, 0, 20, 3).map(String), answer: String(r), explain: a + " + " + b + " = " + r + "." };
      }
      if (type === "kurang") {
        const a = int(5, 20), b = int(1, a - 1), r = a - b;
        return { subject: "Matematika", skill_id: "MTH-12", difficulty: "Mudah", prompt: n1 + " punya " + a + " " + item + ". " + n1 + " memberikan " + b + " " + item + " kepada adiknya. Berapa sisa " + item + " " + n1 + "?", options: near(r, 0, 20, 3).map(String), answer: String(r), explain: a + " - " + b + " = " + r + "." };
      }
      if (type === "lebih") {
        const a = int(2, 14), b = int(1, 20 - a), r = a + b;
        return { subject: "Matematika", skill_id: "MTH-12", difficulty: "Sedang", prompt: n1 + " punya " + a + " " + item + ". " + n2 + " punya " + b + " " + item + " lebih banyak daripada " + n1 + ". Berapa " + item + " " + n2 + "?", options: near(r, 0, 20, 3).map(String), answer: String(r), explain: "Lebih banyak berarti ditambah: " + a + " + " + b + " = " + r + "." };
      }
      const a = int(3, 20), b = int(1, a - 1), r = a - b;
      return { subject: "Matematika", skill_id: "MTH-12", difficulty: "Sedang", prompt: n1 + " punya " + a + " " + item + ". " + n2 + " punya " + b + " " + item + ". Berapa selisih " + item + " mereka?", options: near(r, 0, 20, 3).map(String), answer: String(r), explain: "Selisih artinya dikurangi: " + a + " - " + b + " = " + r + "." };
    }
    case "eng_color": {
      const [word, hex] = pick(COLORS);
      return {
        subject: "English", skill_id: "ENG-U3-01", difficulty: "Mudah",
        prompt: "What color is this?",
        options: shuffle(COLORS.map((c) => c[0])), answer: word,
        explain: "Warna ini adalah " + word + ".",
        visual: { t: "shape", name: "lingkaran", color: hex },
      };
    }
    case "count": {
      const [emoji, name] = pick(THINGS);
      const n = int(3, 20);
      return {
        subject: "Matematika", skill_id: "MTH-01", difficulty: n <= 10 ? "Mudah" : "Sedang",
        prompt: "Berapa banyak " + name + " pada gambar?",
        options: near(n, 1, 25, 3).map(String), answer: String(n),
        explain: "Hitung satu per satu. Ada " + n + " " + name + ".",
        visual: { t: "count", emoji, n },
      };
    }
    case "fraction": {
      const parts = pick([1, 2, 4]);
      const answer = parts === 1 ? "1 utuh" : parts === 2 ? "1/2" : "1/4";
      return {
        subject: "Matematika", skill_id: "MTH-09", difficulty: "Sedang",
        prompt: "Bagian yang berwarna biru menunjukkan pecahan...",
        options: shuffle(["1/2", "1/4", "1 utuh"]), answer,
        explain: parts === 1 ? "Seluruh bagian berwarna, jadi 1 utuh." : "Gambar dibagi " + parts + " sama besar dan 1 bagian berwarna, jadi " + answer + ".",
        visual: { t: "fraction", shape: pick(["circle", "rect"]), parts, shadedIndex: int(0, parts - 1) },
      };
    }
    case "clock": {
      const h = int(1, 12);
      return {
        subject: "Matematika", skill_id: "MTH-10", difficulty: "Sedang",
        prompt: "Jam di atas menunjukkan pukul berapa?",
        options: near(h, 1, 12, 3).map((x) => "Pukul " + x), answer: "Pukul " + h,
        explain: "Jarum pendek menunjuk angka " + h + " dan jarum panjang menunjuk angka 12, jadi pukul " + h + " tepat.",
        visual: { t: "clock", h },
      };
    }
    case "pattern": {
      const sets = [["🔴", "🔵", "🟡", "🟢"], ["🍎", "🍌", "🍇", "🍓"], ["⭐", "🌙", "☀️", "☁️"], ["🐱", "🐶", "🐟", "🐥"]];
      const set = shuffle(pick(sets));
      const unit = int(2, 3);
      const base = set.slice(0, unit);
      const len = unit === 2 ? int(5, 7) : int(7, 8);
      const items = Array.from({ length: len }, (_, i) => base[i % unit]);
      const next = base[len % unit];
      const others = shuffle(set.filter((x) => x !== next)).slice(0, 2);
      return {
        subject: "Matematika", skill_id: "MTH-08", difficulty: unit === 2 ? "Mudah" : "Sedang",
        prompt: "Gambar apa yang cocok menggantikan tanda tanya (?)",
        options: shuffle([next, ...others]), answer: next,
        explain: "Pola ini berulang. Gambar berikutnya adalah " + next + ".",
        visual: { t: "pattern", items },
      };
    }
    case "shape": {
      const names = ["lingkaran", "segitiga", "persegi", "persegi panjang"];
      const name = pick(names);
      const color = pick(["#ef476f", "#ffb703", "#4aa3ff", "#8ac926", "#9b5de5", "#ff7a1a"]);
      return {
        subject: "Matematika", skill_id: "MTH-11", difficulty: "Mudah",
        prompt: "Gambar di atas berbentuk apa?",
        options: shuffle([name, ...shuffle(names.filter((x) => x !== name)).slice(0, 2)]), answer: name,
        explain: "Bangun ini bernama " + name + ".",
        visual: { t: "shape", name, color },
      };
    }
    case "pictogram": {
      const fruits: Array<[string, string]> = [["🍎", "Apel"], ["🍌", "Pisang"], ["🍇", "Anggur"], ["🍓", "Stroberi"]];
      const cats = shuffle(fruits).slice(0, int(3, 4));
      const counts = shuffle([1, 2, 3, 4, 5, 6]).slice(0, cats.length);
      const items = cats.map((c, i) => ({ emoji: c[0], label: c[1], n: counts[i] }));
      const visual = { t: "pictogram", items };
      if (Math.random() < 0.5) {
        const top = items.reduce((a, b) => (b.n > a.n ? b : a));
        const wrong = shuffle(items.filter((x) => x.label !== top.label)).slice(0, 2).map((x) => x.label);
        return {
          subject: "Matematika", skill_id: "MTH-12", difficulty: "Mudah",
          prompt: "Buah apa yang paling banyak?", options: shuffle([top.label, ...wrong]), answer: top.label,
          explain: top.label + " paling banyak, yaitu " + top.n + ".", visual,
        };
      }
      const t = pick(items);
      return {
        subject: "Matematika", skill_id: "MTH-12", difficulty: "Mudah",
        prompt: "Berapa banyak " + t.label.toLowerCase() + "?", options: near(t.n, 1, 8, 3).map(String), answer: String(t.n),
        explain: "Hitung gambarnya. Ada " + t.n + " " + t.label.toLowerCase() + ".", visual,
      };
    }
    case "eng_count": {
      const [emoji, , plural] = pick(THINGS);
      const n = int(1, 10);
      return {
        subject: "English", skill_id: "ENG-U3-01", difficulty: "Mudah",
        prompt: "How many " + plural + " are there?",
        options: near(n, 1, 10, 4).map((x) => WORDS[x]), answer: WORDS[n],
        explain: "Ada " + n + " benda. Angka " + n + " dalam bahasa Inggris: " + WORDS[n] + ".",
        visual: { t: "count", emoji, n },
      };
    }
    case "eng_listen_number": {
      const n = int(1, 10);
      return {
        subject: "English", skill_id: "ENG-U3-01", difficulty: "Mudah",
        prompt: "Dengarkan. Angka berapa yang kamu dengar?",
        options: near(n, 1, 10, 4).map(String), answer: String(n),
        explain: "Yang diucapkan adalah \"" + WORDS[n] + "\", artinya " + n + ".", audio: WORDS[n],
      };
    }
    case "eng_listen_word": {
      const group = pick([{ w: FAMILY, s: "ENG-U1-01" }, { w: CLASSROOM, s: "ENG-U2-01" }, { w: COLORS.map((c) => c[0]), s: "ENG-U3-01" }]);
      const word = pick(group.w);
      return {
        subject: "English", skill_id: group.s, difficulty: "Sedang",
        prompt: "Dengarkan. Kata apa yang kamu dengar?",
        options: shuffle([word, ...shuffle(group.w.filter((x) => x !== word)).slice(0, 3)]), answer: word,
        explain: "Kata yang diucapkan adalah \"" + word + "\".", audio: word,
      };
    }
    case "eng_listen_spelling": {
      const word = pick(SPELL_WORDS);
      const wrong = misspell(word);
      if (wrong.length < 2) return null;
      const wordSkill = FAMILY.includes(word) ? "ENG-U1-01" : CLASSROOM.includes(word) ? "ENG-U2-01" : "ENG-U3-01";
      return {
        subject: "English", skill_id: wordSkill, difficulty: "Sedang",
        prompt: "Dengarkan. Bagaimana cara menulis kata yang kamu dengar?",
        options: shuffle([word, ...wrong]), answer: word,
        explain: "Tulisan yang benar adalah \"" + word + "\". Kadang cara menulis dan cara mengucapkan berbeda.", audio: word,
      };
    }
    case "eng_listen_expression": {
      const p = pick(PAIRS);
      const wrong = shuffle(PAIRS.filter((x) => x.group !== p.group)).slice(0, 3).map((x) => x.a);
      return {
        subject: "English", skill_id: "ENG-U1-02", difficulty: "Sedang",
        prompt: "Dengarkan pertanyaan. Jawaban mana yang tepat?",
        options: shuffle([p.a, ...wrong]), answer: p.a,
        explain: "Pertanyaannya: \"" + p.q + "\". Jawaban yang tepat: \"" + p.a + "\".", audio: p.q,
      };
    }
  }
  return null;
}

/** Buat sampai `count` soal berbeda dari jenis `kind`, dan lewati yang sudah ada (existingKeys). */
export function makeBatch(kind: string, count: number, existingKeys: Set<string>, skill?: string): AutoQuestion[] {
  const result: AutoQuestion[] = [];
  const seen = new Set(existingKeys);
  for (let tries = 0; tries < count * 60 && result.length < count; tries++) {
    const q = make(kind);
    if (!q) continue;
    if (skill && q.skill_id !== skill) continue;
    const key = questionKey({ prompt: q.prompt, visual: q.visual, audio: q.audio });
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(q);
  }
  return result;
}

/** Campur beberapa jenis soal otomatis secara bergiliran (untuk satu materi yang punya banyak jenis). */
export function makeMixed(kinds: string[], count: number, existing: Set<string>, skill?: string): AutoQuestion[] {
  const seen = new Set(existing);
  const out: AutoQuestion[] = [];
  for (let round = 0; round < count * 2 && out.length < count; round++) {
    for (const kind of kinds) {
      if (out.length >= count) break;
      const [q] = makeBatch(kind, 1, seen, skill);
      if (!q) continue;
      seen.add(questionKey({ prompt: q.prompt, visual: q.visual, audio: q.audio }));
      out.push(q);
    }
  }
  return out;
}
