// Peta: materi (indikator) -> cakupan buku dan jenis soal otomatis. Dipakai halaman Buat Soal Baru
// supaya pengguna cukup memilih satu materi, lalu cakupan dan jenis soal terisi sendiri.

export type MateriInfo = {
  scopeIds: string[];
  autos: string[];
  beyondBook?: boolean;
  tip?: string;
};

export const MATERI: Record<string, MateriInfo> = {
  "MTH-01": { scopeIds: ["MAT-B1", "MAT-B7"], autos: ["count"] },
  "MTH-02": { scopeIds: ["MAT-B1", "MAT-B7"], autos: ["place", "place3"], tip: "Soal nilai tempat yang lama hanya punya satu pola. Pakai jenis otomatis supaya lebih bervariasi." },
  "MTH-03": { scopeIds: ["MAT-B1", "MAT-B7"], autos: ["compare", "order"] },
  "MTH-04": { scopeIds: ["MAT-B2"], autos: ["add20"] },
  "MTH-05": { scopeIds: ["MAT-P1"], autos: [], beyondBook: true },
  "MTH-06": { scopeIds: ["MAT-B2"], autos: ["sub20"] },
  "MTH-07": { scopeIds: ["MAT-P2"], autos: [], beyondBook: true },
  "MTH-08": { scopeIds: ["MAT-B4"], autos: ["pattern"] },
  "MTH-09": { scopeIds: ["MAT-B5"], autos: ["fraction"] },
  "MTH-10": { scopeIds: ["MAT-B6"], autos: ["clock"] },
  "MTH-11": { scopeIds: ["MAT-B3"], autos: ["shape"] },
  "MTH-12": { scopeIds: ["MAT-B2"], autos: ["story20", "pictogram"] },
  "MTH-13": { scopeIds: ["MAT-X1"], autos: ["mul", "mulrepeat", "mulstory"] },
  "ENG-U1-01": { scopeIds: ["ENG-K2-2"], autos: ["eng_listen_word", "eng_listen_spelling"] },
  "ENG-U1-02": { scopeIds: ["ENG-K2-1"], autos: ["eng_listen_expression"] },
  "ENG-U2-01": { scopeIds: ["ENG-K2-3"], autos: ["eng_listen_word", "eng_listen_spelling"] },
  "ENG-U3-01": { scopeIds: ["ENG-K2-4"], autos: ["eng_count", "eng_color", "eng_listen_number", "eng_listen_word", "eng_listen_spelling"] },
  "ENG-PH-01": { scopeIds: ["ENG-K2-1"], autos: [] },
};
