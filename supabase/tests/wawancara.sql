-- Uji manual di SQL Editor setelah 0024. Semua perubahan dibatalkan di akhir (rollback).
-- Berhasil bila berakhir dengan pesan "RLS wawancara: semua sesuai"; galat pertama menyebut aturan yang bocor.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000b1', 'uji-wwc-admin@contoh.test'),
  ('00000000-0000-4000-8000-0000000000b2', 'uji-wwc-viewer@contoh.test'),
  ('00000000-0000-4000-8000-0000000000b3', 'uji-wwc-pengurus@contoh.test'),
  ('00000000-0000-4000-8000-0000000000b4', 'uji-wwc-humas@contoh.test');
insert into public.profiles (id, email, nama, roles, aktif) values
  ('00000000-0000-4000-8000-0000000000b1', 'uji-wwc-admin@contoh.test', 'Uji Admin', '{ADMIN_SANTRI}', true),
  ('00000000-0000-4000-8000-0000000000b2', 'uji-wwc-viewer@contoh.test', 'Uji Viewer', '{VIEWER}', true),
  ('00000000-0000-4000-8000-0000000000b3', 'uji-wwc-pengurus@contoh.test', 'Uji Pengurus', '{PENGURUS}', true),
  ('00000000-0000-4000-8000-0000000000b4', 'uji-wwc-humas@contoh.test', 'Uji Humas', '{HUMAS}', true)
  on conflict (id) do update set roles = excluded.roles, nama = excluded.nama, aktif = true;

insert into public.santri (id, "namaLengkap", nik, "tempatLahir", "tanggalLahir", "jenisKelamin", jenjang, kelas, "sekolahSekarang", "tahunMasuk", "statusPendaftaran", "diputuskanAt") values
  ('uji-wwc-a', 'Uji A', '9999000022220001', 'Bogor', '2014-01-01', 'IKHWAN', 'SMP', '7', '-', 2099, 'CALON', null),
  ('uji-wwc-b', 'Uji B', '9999000022220002', 'Bogor', '2014-01-01', 'IKHWAN', 'SMP', '7', '-', 2099, 'CALON', null),
  ('uji-wwc-lama', 'Uji Lama', '9999000022220003', 'Bogor', '2014-01-01', 'IKHWAN', 'SMP', '7', '-', 2098, 'DITOLAK', now() - interval '13 months'),
  ('uji-wwc-baru', 'Uji Baru', '9999000022220004', 'Bogor', '2014-01-01', 'IKHWAN', 'SMP', '7', '-', 2098, 'DITOLAK', now() - interval '11 months');
insert into public.wawancara ("santriId", "jawabanOrtu", "ortuDikirimAt") values
  ('uji-wwc-lama', '{}', now()), ('uji-wwc-baru', '{}', now());
insert into public.wawancara ("santriId", "jawabanOrtu", "ortuDikirimAt") values ('uji-wwc-a', '{"kisaran": "BAWAH_1"}', now());
insert into public.tatib_santri (id, kelompok, judul, butir) values ('00000000-0000-4000-8000-0000000000c1', 'IKHWAN', 'Uji', '[]');

create or replace function pg_temp.sebagai(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.pastikan(ok boolean, aturan text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'GAGAL: %', aturan; end if; end $$;

-- Jawaban calon yang ditolak lebih dari setahun lalu ikut terhapus saat ada wawancara baru.
select pg_temp.pastikan(not exists (select 1 from public.wawancara where "santriId" = 'uji-wwc-lama'), 'jawaban lama terhapus');
select pg_temp.pastikan(exists (select 1 from public.wawancara where "santriId" = 'uji-wwc-baru'), 'jawaban belum setahun tetap ada');
insert into public.documents (id, "santriId", kategori, "storagePath") values ('uji-wwc-dok', 'uji-wwc-a', 'RAPOR_AKHIR', 'pendaftaran/uji-wwc-a/x.jpg');

set local role authenticated;

do $$
declare u uuid;
begin
  foreach u in array array['00000000-0000-4000-8000-0000000000b2','00000000-0000-4000-8000-0000000000b3','00000000-0000-4000-8000-0000000000b4']::uuid[] loop
    perform pg_temp.sebagai(u);
    perform pg_temp.pastikan(not exists (select 1 from public.wawancara), 'selain petugas tidak membaca wawancara');
    perform pg_temp.pastikan(not exists (select 1 from public.tatib_santri), 'selain petugas tidak membaca tatib');
    begin
      perform public.catat_wawancara('uji-wwc-b', 'catatan', 'x', '{"catatan": "x"}');
      raise exception 'GAGAL: selain petugas bisa mencatat';
    exception when insufficient_privilege then null; end;
  end loop;
end $$;

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000b1'); -- Admin Santri
select pg_temp.pastikan((select "jawabanOrtu"->>'kisaran' = 'BAWAH_1' from public.wawancara where "santriId" = 'uji-wwc-a'), 'petugas membaca jawaban');
select pg_temp.pastikan(public.catat_wawancara('uji-wwc-a', 'catatan', 'kisaran', '{"status": "COCOK", "nama": "Palsu"}'), 'petugas mencatat');
select pg_temp.pastikan(public.catat_wawancara('uji-wwc-a', 'catatan', 'tanggungan', '{"status": "BERUBAH", "jawaban": "5"}'), 'catatan kedua');
select pg_temp.pastikan((select catatan->'kisaran'->>'status' = 'COCOK' and catatan->'kisaran'->>'nama' = 'Uji Admin' and catatan ? 'tanggungan'
  from public.wawancara where "santriId" = 'uji-wwc-a'), 'catatan digabung dan nama petugas diisi database');
select pg_temp.pastikan(public.catat_wawancara('uji-wwc-a', 'catatan', 'tanggungan', null), 'menghapus catatan');
select pg_temp.pastikan((select not catatan ? 'tanggungan' and catatan ? 'kisaran' from public.wawancara where "santriId" = 'uji-wwc-a'), 'hanya satu catatan terhapus');
select pg_temp.pastikan(public.catat_wawancara('uji-wwc-b', 'nilai', 'tatib', '{"pilihan": "SIAP"}'), 'baris dibuat bila keluarga belum mengisi');
do $$ begin update public.wawancara set "jawabanOrtu" = '{}' where "santriId" = 'uji-wwc-a'; raise exception 'GAGAL: petugas menimpa jawaban keluarga';
exception when insufficient_privilege then null; end $$;
do $$ begin delete from public.wawancara; raise exception 'GAGAL: petugas menghapus wawancara';
exception when insufficient_privilege then null; end $$;
update public.wawancara set "jadwalAt" = now(), tempat = 'Kantor', petugas = 'Petugas uji', "selesaiAt" = now() where "santriId" = 'uji-wwc-a';
select pg_temp.pastikan(not public.catat_wawancara('uji-wwc-a', 'catatan', 'kisaran', '{"status": "BERUBAH"}'), 'wawancara yang ditutup tidak bisa dicatat');

insert into public.tatib_santri (kelompok, judul, butir, "createdBy") values ('AKHWAT', 'Uji putri', '[]', auth.uid());
do $$ begin update public.tatib_santri set judul = 'x'; raise exception 'GAGAL: versi tatib bisa diubah';
exception when insufficient_privilege then null; end $$;
do $$ begin insert into public.tatib_santri (kelompok, judul, butir) values ('AKHWAT', 'Tanpa nama', '[]'); raise exception 'GAGAL: versi tatib tanpa pembuat';
exception when insufficient_privilege then null; end $$;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin perform 1 from public.wawancara; raise exception 'GAGAL: pengunjung membaca wawancara';
exception when insufficient_privilege then null; end $$;
do $$ begin perform 1 from public.tatib_santri; raise exception 'GAGAL: pengunjung membaca tatib';
exception when insufficient_privilege then null; end $$;
do $$ begin perform public.catat_wawancara('uji-wwc-a', 'catatan', 'x', '{}'); raise exception 'GAGAL: pengunjung mencatat';
exception when insufficient_privilege then null; end $$;

reset role;
do $$ begin raise notice 'RLS wawancara: semua sesuai'; end $$;
rollback;
