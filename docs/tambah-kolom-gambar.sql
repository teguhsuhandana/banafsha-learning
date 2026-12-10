-- Jalankan SEKALI di Supabase > SQL Editor (aman, tidak menghapus apa pun).
-- Menambah kolom untuk menyimpan gambar soal.
alter table questions add column if not exists visual jsonb;
