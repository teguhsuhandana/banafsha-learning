-- ============================================================
-- PEMBERSIHAN BANK SOAL BANAFSHA (Supabase > SQL Editor)
-- Jalankan BERTAHAP. Mulai dari LANGKAH 1 (hanya melihat, tidak mengubah apa pun).
-- ============================================================

-- LANGKAH 1: AUDIT (aman, hanya membaca) -----------------------
-- Berapa soal per mapel, dan berapa yang benar-benar unik?
select subject,
       count(*) as total_soal,
       count(distinct lower(regexp_replace(prompt, '[^[:alnum:]]+', ' ', 'g'))) as soal_unik
from questions
group by subject
order by subject;

-- Berapa soal rusak per mapel?
with q as (select id, subject, prompt, answer, options_json::text::jsonb as o from questions)
select subject,
       count(*) filter (where jsonb_typeof(o) <> 'array' or jsonb_array_length(o) not between 3 and 4) as jumlah_opsi_aneh,
       count(*) filter (where jsonb_typeof(o) = 'array' and not (o @> to_jsonb(answer))) as kunci_tidak_ada_di_opsi,
       count(*) filter (where length(prompt) > 260) as kalimat_terlalu_panjang
from q
group by subject
order by subject;

-- 20 soal yang paling sering diulang
select lower(regexp_replace(prompt, '[^[:alnum:]]+', ' ', 'g')) as kalimat, subject, count(*) as berapa_kali
from questions
group by 1, 2
having count(*) > 1
order by berapa_kali desc
limit 20;

-- LANGKAH 2: CADANGAN (wajib sebelum menghapus) -----------------
create table if not exists questions_backup_20261210 as select * from questions;

-- LANGKAH 3A: HAPUS SOAL YANG MEMAKAI GAMBAR/DIAGRAM/SUARA YANG TIDAK ADA
-- (contoh: "Perhatikan gambar. Bagian biru menunjukkan pecahan..." dan "[DIAGRAM] Lengkapi bagian yang rumpang")
delete from questions
where prompt ~* '(\[diagram\]|gambar|perhatikan|diagram|tabel|foto|dengarkan)';

-- LANGKAH 3B: HAPUS SOAL KEMBAR (sisakan satu per kalimat) -------
delete from questions
where id in (
  select id from (
    select id,
           row_number() over (
             partition by subject, lower(regexp_replace(prompt, '[^[:alnum:]]+', ' ', 'g'))
             order by id
           ) as urutan
    from questions
  ) t
  where urutan > 1
);

-- LANGKAH 4: HAPUS SOAL PILIHAN GANDA RUSAK (kunci tidak ada di pilihan) ---
-- Soal isian angka (NUM) dan urutan (ORDER) memang tanpa pilihan, jadi TIDAK dihapus.
delete from questions
where id in (
  select id from (select id, q_type, answer, options_json::text::jsonb as o from questions) q
  where q_type = 'MCQ' and (jsonb_typeof(o) <> 'array' or not (o @> to_jsonb(answer)))
);

-- KALAU SALAH HAPUS, kembalikan dari cadangan:
-- insert into questions select * from questions_backup_20261210 on conflict do nothing;

-- CATATAN: setelah ada soal bergambar, JANGAN jalankan LANGKAH 3A dan 3B lagi.
-- 3A akan menghapus soal bergambar, dan 3B menganggap soal bergambar sebagai kembar.
