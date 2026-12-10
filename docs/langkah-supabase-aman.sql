-- ============================================================
-- LANGKAH SUPABASE: rincian materi + pengamanan data
-- Jalankan di Supabase > SQL Editor. Tempel SEMUA, lalu klik Run (sekali saja).
-- Aman dijalankan ulang. Tidak ada data yang dihapus.
-- ============================================================

-- 1. Tabel hasil per soal (untuk "Peta Materi per Mapel" di Riwayat Belajar)
create table if not exists question_results (
  id bigint generated always as identity primary key,
  student_name text not null,
  subject text not null,
  skill_id text,
  question_id text,
  is_correct boolean not null,
  created_at timestamptz not null default now()
);

-- 2. Kolom gambar soal (kalau belum ada)
alter table questions add column if not exists visual jsonb;

-- 3. Pengamanan: aplikasi hanya boleh MEMBACA dan MENAMBAH data.
--    Mengubah atau menghapus dari luar menjadi tidak mungkin (hanya lewat SQL Editor).
alter table questions        enable row level security;
alter table skills           enable row level security;
alter table quiz_attempts    enable row level security;
alter table mistakes         enable row level security;
alter table question_results enable row level security;

drop policy if exists "baca soal" on questions;
drop policy if exists "tambah soal" on questions;
create policy "baca soal"   on questions for select to anon, authenticated using (true);
create policy "tambah soal" on questions for insert to anon, authenticated with check (true);

drop policy if exists "baca indikator" on skills;
create policy "baca indikator" on skills for select to anon, authenticated using (true);

drop policy if exists "baca riwayat" on quiz_attempts;
drop policy if exists "tambah riwayat" on quiz_attempts;
create policy "baca riwayat"   on quiz_attempts for select to anon, authenticated using (true);
create policy "tambah riwayat" on quiz_attempts for insert to anon, authenticated with check (true);

drop policy if exists "baca kesalahan" on mistakes;
drop policy if exists "tambah kesalahan" on mistakes;
create policy "baca kesalahan"   on mistakes for select to anon, authenticated using (true);
create policy "tambah kesalahan" on mistakes for insert to anon, authenticated with check (true);

drop policy if exists "baca hasil" on question_results;
drop policy if exists "tambah hasil" on question_results;
create policy "baca hasil"   on question_results for select to anon, authenticated using (true);
create policy "tambah hasil" on question_results for insert to anon, authenticated with check (true);

-- Tabel yang tidak dipakai aplikasi dikunci penuh:
alter table study_sessions enable row level security;

-- 4. Indikator baru untuk soal perkalian 1, 2, 3
insert into skills (skill_id, subject, domain, name)
select 'MTH-13', 'Matematika', 'Perkalian', 'Perkalian 1, 2, dan 3'
where not exists (select 1 from skills where skill_id = 'MTH-13');

-- JIKA ADA YANG RUSAK setelah ini, matikan pengamanan satu tabel dengan:
-- alter table questions disable row level security;
