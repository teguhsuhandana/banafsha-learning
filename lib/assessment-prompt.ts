// Ringkasan "Master Prompt V3" untuk generator soal BANAFSHA (Matematika Kelas II, Bahasa Inggris Kelas III).
// Batas materi diambil dari Master Prompt V3 bagian 2.2 dan 2.3.

export type Scope = { id: string; subject: string; label: string; text: string; maxNumber?: number };

export const SCOPES: Scope[] = [
  { id: "MAT-B1", subject: "Matematika", label: "Bab 1: Bilangan sampai 50", maxNumber: 50,
    text: "Membilang, membaca, menulis bilangan sampai 50; nilai tempat; membandingkan; mengurutkan tiga bilangan." },
  { id: "MAT-B2", subject: "Matematika", label: "Bab 2: Tambah & kurang sampai 20", maxNumber: 20,
    text: "Penjumlahan dan pengurangan dengan hasil dan banyak benda sampai 20; soal cerita dua langkah (lebihnya, kurangnya, selisih, jumlah)." },
  { id: "MAT-B3", subject: "Matematika", label: "Bab 3: Bangun datar & ruang (tanpa gambar)",
    text: "Ciri bangun datar (segitiga, segi empat, segi banyak, lingkaran) dan bangun ruang (kubus, balok, tabung, kerucut, bola) yang bisa ditanyakan lewat kata-kata, misalnya jumlah sisi atau benda sehari-hari yang berbentuk seperti itu." },
  { id: "MAT-B4", subject: "Matematika", label: "Bab 4: Posisi & pola",
    text: "Posisi (kanan, kiri, depan, belakang, atas, bawah) lewat cerita singkat; pola berulang dari warna, bentuk, gerakan, suara, atau huruf yang ditulis dengan kata-kata." },
  { id: "MAT-B5", subject: "Matematika", label: "Bab 5: Setengah & seperempat",
    text: "Setengah dari benda utuh, setengah dari kumpulan benda, dan seperempat dari benda utuh, ditanyakan lewat cerita (misalnya membagi kue atau buah)." },
  { id: "MAT-B6", subject: "Matematika", label: "Bab 6: Berat, jam, lama waktu",
    text: "Membandingkan berat (lebih berat, lebih ringan, sama berat, paling); satuan tidak baku; jam tepat (ditulis seperti 03.00); lebih lama dan lebih sebentar." },
  { id: "MAT-B7", subject: "Matematika", label: "Bab 7: Bilangan sampai 100", maxNumber: 100,
    text: "Membilang, membaca, menulis sampai 100; puluhan dan satuan; estimasi; membandingkan dan mengurutkan bilangan." },
  { id: "ENG-C1", subject: "English", label: "Chapter 1: My Self",
    text: "Greetings, my name, age, favorite activity, numbers 1-10." },
  { id: "ENG-C2", subject: "English", label: "Chapter 2: My Family",
    text: "brother, father, grandmother, mother, sister; who is he/she; where are you from; places of origin." },
  { id: "ENG-C3", subject: "English", label: "Chapter 3: Family Activities at Home",
    text: "cooking, mopping the floor, washing the dishes, sweeping the floor, making the bed, gardening; parts of the house." },
  { id: "ENG-C4", subject: "English", label: "Chapter 4: My School",
    text: "classroom, library, canteen, in front of, between; there is / there are; is there." },
  { id: "ENG-C5", subject: "English", label: "Chapter 5: My Classroom",
    text: "desk, whiteboard, pencil, eraser, in, under, his, her, red; what is this, whose." },
  { id: "ENG-C6", subject: "English", label: "Chapter 6: My Teacher",
    text: "librarian, school principal, teacher, kind, patient; who is he/she; what is he/she like." },
];

export function scopesFor(subject: string): Scope[] {
  return SCOPES.filter((s) => s.subject === subject);
}

export const SYSTEM_V3 = `Kamu adalah mesin asesmen untuk siswa SD/MI berumur 7-9 tahun, mengikuti Kurikulum Merdeka.
Prioritas: (1) jawaban benar, (2) sesuai batas materi, (3) kalimat jelas, (4) cocok untuk usia, (5) variasi.
ATURAN:
1. Satu soal mengukur satu indikator. Kalimat pendek (maksimal 20 kata), konteks dekat dengan anak Indonesia (Budi, Sari, Dimas, Ani, jajanan, hewan, sekolah, keluarga).
2. Tepat SATU jawaban benar. Pengecoh masuk akal tetapi pasti salah. Dilarang "semua jawaban benar/salah". Jangan membocorkan jawaban di dalam soal.
3. Variasi: ubah konteks, bentuk pertanyaan, data, dan cara penyelesaian, bukan hanya nama dan angka. Jangan menyalin soal buku. Dilarang mengulang atau memparafrase "SOAL YANG SUDAH ADA".
4. Soal HARUS bisa dijawab dari teks saja. Dilarang soal yang butuh gambar, diagram, tabel, foto, atau suara (misalnya "perhatikan gambar", "dengarkan", "lihat gambar"). Jika sebuah ide butuh itu, jangan dibuat.
5. Pakai hanya materi dan kosakata di "BATAS MATERI". Jangan mengarang isi materi, halaman, atau sumber.
6. Hitung ulang jawaban dari awal secara mandiri, tulis di "recomputed_answer". Jika hasilnya berbeda dari "answer", status REJECTED.
MATEMATIKA: angka di dalam soal, setiap langkah hitung, dan hasilnya tidak boleh melebihi batas bab. Soal cerita memuat tokoh/benda, data, dan pertanyaan yang jelas; satuan konsisten.
BAHASA INGGRIS: hanya kosakata dan ungkapan di batas materi; dialog alami; tanpa tata bahasa di luar cakupan (simple past, plural tidak beraturan). Kalimat soal sangat singkat; penjelasan boleh berbahasa Indonesia.
KONFLIK SUMBER: jangan memakai asal ibu Pipit (sumber bertentangan: Cianjur/Bandung); kepala sekolah Ibu Woro memakai "she"; jangan memakai "Math teacher". Jika ragu pada fakta, status NEEDS_REVIEW.
STATUS: READY hanya jika semua pemeriksaan lulus; NEEDS_REVIEW jika ragu atau kunci tidak bisa dibuktikan; REJECTED jika jawaban salah, ambigu, atau di luar batas materi.
Keluarkan HANYA JSON array yang valid. Tanpa Markdown dan tanpa komentar.`;

export const SYSTEM_GENERIC = `Kamu adalah guru SD kelas 2 yang berpengalaman (Kurikulum Merdeka). Muridmu berumur 7-8 tahun.
Aturan sama dengan asesmen SD: kalimat pendek, konteks anak Indonesia, tepat satu jawaban benar, pengecoh masuk akal, tanpa soal yang butuh gambar atau suara, dan tidak mengulang "SOAL YANG SUDAH ADA".
Hitung ulang jawaban sendiri di "recomputed_answer". Jika ragu, status NEEDS_REVIEW. Jika jawaban salah atau ambigu, status REJECTED.
Keluarkan HANYA JSON array yang valid.`;

export const SYSTEM_SOLVER = `Kamu adalah siswa SD yang pintar dan teliti. Jawab setiap soal sendiri, langkah demi langkah di dalam kepalamu.
Keluarkan HANYA JSON array berisi teks pilihan yang kamu pilih, urut sesuai nomor soal. Teks harus persis sama dengan salah satu pilihan.`;

export type PromptInput = {
  subject: string;
  scope: Scope | null;
  extraText: string;
  difficulty: string;
  count: number;
  avoidList: string;
  optionCount: number;
};

export function buildGenerationPrompt(i: PromptInput): string {
  const level =
    i.difficulty === "Campuran"
      ? "campuran: 40% easy, 40% medium, 20% challenging (tetap dalam batas materi)"
      : ({ Mudah: "easy (satu langkah)", Sedang: "medium (dua langkah atau cerita pendek)", HOTS: "challenging (penalaran sederhana, tetap kelas 2)" } as Record<string, string>)[i.difficulty] || "medium";
  const batas = [i.scope ? i.scope.label + ": " + i.scope.text : "", i.extraText.trim()].filter(Boolean).join("\n");
  const maxNote = i.scope?.maxNumber ? "\nBATAS ANGKA: semua angka dan hasil maksimal " + i.scope.maxNumber + "." : "";
  return (
    "Buat " + i.count + " soal pilihan ganda mata pelajaran \"" + i.subject + "\".\n" +
    "Tingkat kesulitan: " + level + ".\n" +
    "Setiap soal punya TEPAT " + i.optionCount + " pilihan.\n\n" +
    "BATAS MATERI:\n" + batas + maxNote + "\n\n" +
    "SOAL YANG SUDAH ADA (jangan diulang atau diparafrase):\n" + i.avoidList + "\n\n" +
    "Format JSON array, setiap elemen:\n" +
    "{\"prompt\":\"...\",\"options\":[...],\"answer\":\"(sama persis dengan salah satu options)\",\"explanation\":\"1-2 kalimat sederhana\"," +
    "\"difficulty\":\"easy|medium|challenging\",\"recomputed_answer\":\"(jawaban hasil hitung ulang)\"," +
    "\"needs_visual\":false,\"needs_audio\":false,\"status\":\"READY|NEEDS_REVIEW|REJECTED\"}"
  );
}

export function mapDifficulty(d: unknown, fallback: string): string {
  const v = String(d ?? "").toLowerCase();
  if (v === "easy") return "Mudah";
  if (v === "medium") return "Sedang";
  if (v === "challenging") return "HOTS";
  return fallback === "Campuran" ? "Sedang" : fallback;
}

/** Periksa hitungan sederhana "a + b" / "a - b" dan batas angka bab. */
export function checkMath(prompt: string, answer: string, maxNumber?: number): "ok" | "salah" | "melebihi" {
  const numbers = (prompt.match(/\d+/g) || []).map(Number);
  const ans = Number(answer.replace(/[^\d-]/g, ""));
  if (maxNumber && (numbers.some((n) => n > maxNumber) || (Number.isFinite(ans) && ans > maxNumber))) return "melebihi";
  const m = prompt.match(/(\d+)\s*([+\-−])\s*(\d+)\s*=/);
  if (m && /^-?\d+$/.test(answer.trim())) {
    const a = Number(m[1]);
    const b = Number(m[3]);
    const result = m[2] === "+" ? a + b : a - b;
    if (result !== Number(answer.trim())) return "salah";
  }
  return "ok";
}
