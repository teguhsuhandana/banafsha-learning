// Ringkasan "Master Prompt V3" untuk generator soal BANAFSHA (Matematika Kelas II, Bahasa Inggris (level kelas 2)).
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
  { id: "ENG-K2-1", subject: "English", label: "Greetings & My Self",
    text: "Hi, hello; I am...; my name is...; How old are you? I am ... years old; numbers 1-10." },
  { id: "ENG-K2-2", subject: "English", label: "My Family",
    text: "brother, father, grandmother, mother, sister; This is my family; He/She is my...; Who is he/she?; Where are you from? I am from Malang." },
  { id: "ENG-K2-3", subject: "English", label: "My Classroom Things",
    text: "desk, whiteboard, pencil, eraser; What is this? This is a ...; Where is the pencil? It is in the pencil case." },
  { id: "ENG-K2-4", subject: "English", label: "Colors & Numbers (warna dasar)",
    text: "red, blue, yellow, green; numbers 1-10; What color is this? It is red. (warna selain red adalah tambahan di luar buku)" },
  { id: "MAT-P1", subject: "Matematika", label: "Pengayaan: tambah bersusun dengan menyimpan (sampai 100)", maxNumber: 100,
    text: "Penjumlahan dua bilangan dua angka dengan menyimpan (contoh 38 + 27), hasil paling besar 100. Ini pengayaan di luar buku Kelas II." },
  { id: "MAT-P2", subject: "Matematika", label: "Pengayaan: kurang bersusun dengan meminjam (sampai 100)", maxNumber: 100,
    text: "Pengurangan dua bilangan dua angka dengan meminjam (contoh 62 - 28), angka paling besar 100. Ini pengayaan di luar buku Kelas II." },
  { id: "MAT-X1", subject: "Matematika", label: "Perkalian 1, 2, dan 3 (tambahan di luar buku)", maxNumber: 30,
    text: "Perkalian dengan 1, 2, dan 3 (faktor lainnya 1 sampai 10, hasil paling besar 30); penjumlahan berulang; soal cerita kelompok benda yang sama banyak (misalnya tiap kantong berisi sama banyak). Jangan memakai pembagian." },
  { id: "IND-1", subject: "Bahasa Indonesia", label: "Bab 1: Mengenal Perasaan",
    text: "Tema mengenal perasaan (senang, sedih, marah, kesal, takut) dan cara mengelolanya. Soal berupa bacaan pendek 2-4 kalimat yang ditulis di dalam soal, kosakata perasaan, dan kalimat sederhana." },
  { id: "IND-2", subject: "Bahasa Indonesia", label: "Bab 2: Menjaga Kesehatan",
    text: "Tema menjaga kesehatan (makanan sehat, kebersihan, istirahat, olahraga). Bacaan pendek 2-4 kalimat di dalam soal, kosakata, dan kalimat sederhana." },
  { id: "IND-3", subject: "Bahasa Indonesia", label: "Bab 3: Berhati-hati di Mana Saja",
    text: "Tema berhati-hati di rumah, sekolah, dan jalan (keselamatan dan aturan). Bacaan pendek 2-4 kalimat di dalam soal, kosakata, dan urutan kejadian." },
  { id: "IND-4", subject: "Bahasa Indonesia", label: "Bab 4: Keluargaku Unik",
    text: "Tema keluarga (anggota keluarga, kegiatan bersama, berbagi dan mengalah). Bacaan pendek 2-4 kalimat di dalam soal, kosakata, dan kalimat sederhana." },
  { id: "IND-5", subject: "Bahasa Indonesia", label: "Bab 5: Berteman dalam Keragaman",
    text: "Tema berteman dengan teman yang berbeda (saling menghargai, tolong-menolong). Bacaan pendek 2-4 kalimat di dalam soal dan kosakata." },
  { id: "IND-6", subject: "Bahasa Indonesia", label: "Bab 6: Bijak Memakai Uang",
    text: "Tema menabung dan memakai uang dengan bijak (kebutuhan dan keinginan). Bacaan pendek 2-4 kalimat di dalam soal dan kosakata." },
  { id: "IND-7", subject: "Bahasa Indonesia", label: "Bab 7: Sayang Lingkungan",
    text: "Tema merawat lingkungan (membuang sampah, menyiram tanaman, hemat air). Bacaan pendek 2-4 kalimat di dalam soal dan kosakata." },
  { id: "IND-8", subject: "Bahasa Indonesia", label: "Bab 8: Hobi yang Jadi Prestasi",
    text: "Tema hobi dan cita-cita (berlatih, tidak mudah menyerah, bangga pada prestasi). Bacaan pendek 2-4 kalimat di dalam soal dan kosakata." },
  { id: "PPK-1", subject: "Pendidikan Pancasila", label: "Bab 1: Aku Patuh Aturan",
    text: "Aturan di rumah, sekolah, dan lingkungan; manfaat mematuhi aturan; akibat melanggar aturan; contoh perilaku anak sehari-hari." },
  { id: "PPK-2", subject: "Pendidikan Pancasila", label: "Bab 2: Aku Berperilaku Pancasila",
    text: "Sila-sila Pancasila (sila pertama sampai kelima) dan contoh perilaku anak yang sesuai dengan tiap sila. Hanya soal yang bisa dijawab dengan kata-kata, tanpa gambar lambang." },
  { id: "PPK-3", subject: "Pendidikan Pancasila", label: "Bab 3: Aku dan Teman",
    text: "Bermain dan bekerja sama dengan teman, saling menghargai, tolong-menolong, dan menyelesaikan perselisihan dengan baik." },
  { id: "PPK-4", subject: "Pendidikan Pancasila", label: "Bab 4: Aku Peduli Lingkungan",
    text: "Menjaga kebersihan dan kelestarian lingkungan di rumah, sekolah, dan sekitar; contoh perilaku peduli lingkungan." },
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
BAHASA INGGRIS (level pemula, siswa kelas 2): hanya kosakata dan ungkapan di batas materi; kalimat soal sangat singkat (maksimal 8 kata); tanpa tata bahasa lain (simple past, present continuous, there is/are). Penjelasan boleh berbahasa Indonesia.
Jika ragu pada fakta, status NEEDS_REVIEW.
STATUS: READY hanya jika semua pemeriksaan lulus; NEEDS_REVIEW jika ragu atau kunci tidak bisa dibuktikan; REJECTED jika jawaban salah, ambigu, atau di luar batas materi.
BAHASA INDONESIA (kelas 2): kalimat sederhana; jika soal tentang bacaan, tulis bacaan pendek (2-4 kalimat) di dalam soal itu sendiri dan jangan merujuk gambar atau halaman buku.
PENDIDIKAN PANCASILA (kelas 2): contoh perilaku sehari-hari anak, tanpa unsur politik; satu pilihan harus jelas paling tepat.
Keluarkan HANYA JSON array yang valid. Tanpa Markdown dan tanpa komentar.`;

export const SYSTEM_GENERIC = `Kamu adalah guru SD kelas 2 yang berpengalaman (Kurikulum Merdeka). Muridmu berumur 7-8 tahun.
Aturan sama dengan asesmen SD: kalimat pendek, konteks anak Indonesia, tepat satu jawaban benar, pengecoh masuk akal, tanpa soal yang butuh gambar atau suara, dan tidak mengulang "SOAL YANG SUDAH ADA".
Hitung ulang jawaban sendiri di "recomputed_answer". Jika ragu, status NEEDS_REVIEW. Jika jawaban salah atau ambigu, status REJECTED.
Keluarkan HANYA JSON array yang valid.`;

export const SYSTEM_SOLVER = `Kamu adalah siswa SD yang pintar dan teliti. Jawab setiap soal sendiri, langkah demi langkah di dalam kepalamu.
Keluarkan HANYA JSON array berisi teks pilihan yang kamu pilih, urut sesuai nomor soal. Teks harus persis sama dengan salah satu pilihan.`;

export type PromptInput = {
  subject: string;
  scopes: Scope[];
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
  const limits = i.scopes.map((x) => x.maxNumber).filter((n): n is number => typeof n === "number");
  const maxNumber = limits.length > 0 ? Math.max(...limits) : undefined;
  const batas = [...i.scopes.map((x) => x.label + ": " + x.text), i.extraText.trim()].filter(Boolean).join("\n");
  const maxNote = maxNumber ? "\nBATAS ANGKA: semua angka dan hasil maksimal " + maxNumber + "." : "";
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
  const times = prompt.match(/(\d+)\s*[×x*]\s*(\d+)\s*=/);
  if (times && /^-?\d+$/.test(answer.trim()) && Number(times[1]) * Number(times[2]) !== Number(answer.trim())) return "salah";
  const m = prompt.match(/(\d+)\s*([+\-−])\s*(\d+)\s*=/);
  if (m && /^-?\d+$/.test(answer.trim())) {
    const a = Number(m[1]);
    const b = Number(m[3]);
    const result = m[2] === "+" ? a + b : a - b;
    if (result !== Number(answer.trim())) return "salah";
  }
  return "ok";
}
