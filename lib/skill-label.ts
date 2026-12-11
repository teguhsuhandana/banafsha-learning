// Nama materi yang ramah dibaca. Kode teknis tidak boleh tampil di layar anak dan orang tua.

const SPECIAL: Record<string, string> = {
  "GEN-AI": "Soal Tambahan",
  "GEN-AUTO": "Soal Tambahan",
  "-": "Soal Tambahan",
};

export function skillLabel(id: string | null | undefined, names: Record<string, string>): string {
  const key = id || "-";
  if (names[key]) return names[key];
  return SPECIAL[key] ?? key;
}
