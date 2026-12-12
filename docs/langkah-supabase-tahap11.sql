-- Jalankan SEKALI di Supabase > SQL Editor. Aman dijalankan ulang. Tidak ada data yang dihapus.

create table if not exists question_flags (
  id bigint generated always as identity primary key,
  question_id text not null,
  student_name text,
  created_at timestamptz not null default now()
);

create table if not exists learning_notes (
  id bigint generated always as identity primary key,
  student_name text not null,
  note text not null,
  created_at timestamptz not null default now()
);

alter table question_flags enable row level security;
alter table learning_notes enable row level security;

drop policy if exists "baca tanda" on question_flags;
drop policy if exists "tambah tanda" on question_flags;
create policy "baca tanda"   on question_flags for select to anon, authenticated using (true);
create policy "tambah tanda" on question_flags for insert to anon, authenticated with check (true);

drop policy if exists "baca catatan" on learning_notes;
drop policy if exists "tambah catatan" on learning_notes;
create policy "baca catatan"   on learning_notes for select to anon, authenticated using (true);
create policy "tambah catatan" on learning_notes for insert to anon, authenticated with check (true);

-- Untuk MENGEMBALIKAN soal yang salah ditandai (ganti angka/teks id-nya):
-- delete from question_flags where question_id = 'ISI-ID-SOAL';
-- Untuk MENGHAPUS soal yang memang salah dari bank soal:
-- delete from questions where id = 'ISI-ID-SOAL';
