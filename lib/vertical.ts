// Soal hitung ditampilkan bersusun ke bawah seperti di buku tulis.

export type Vertical = { title: string; a: number; b: number; op: "+" | "-" };

/** Mengenali "Hitung hasil penjumlahan: 54 + 17 = ..." dan sejenisnya. Soal cerita tidak diubah. */
export function parseVertical(prompt: string): Vertical | null {
  const m = String(prompt ?? "").trim().match(/^([^\d]*?)\s*(\d{1,3})\s*([+\-−–])\s*(\d{1,3})\s*=\s*(?:\.\.\.|…|\?)?\s*$/);
  if (!m) return null;
  const title = m[1].replace(/[:\s]+$/, "");
  if (title.length > 40) return null;
  const op = m[3] === "+" ? "+" : "-";
  return { title: title || "Hitung", a: Number(m[2]), b: Number(m[4]), op };
}
