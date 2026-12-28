-- Uji manual di SQL Editor setelah 0020. Semua perubahan dibatalkan di akhir (rollback).
-- Berhasil bila berakhir dengan pesan "RLS pendaftaran: semua sesuai"; galat pertama menyebut aturan yang bocor.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'uji-admin@contoh.test'),
  ('00000000-0000-4000-8000-0000000000a2', 'uji-viewer@contoh.test'),
  ('00000000-0000-4000-8000-0000000000a3', 'uji-donatur@contoh.test');
insert into public.profiles (id, email, nama, roles, aktif) values
  ('00000000-0000-4000-8000-0000000000a1', 'uji-admin@contoh.test', 'Uji Admin', '{ADMIN_SANTRI}', true),
  ('00000000-0000-4000-8000-0000000000a2', 'uji-viewer@contoh.test', 'Uji Viewer', '{VIEWER}', true),
  ('00000000-0000-4000-8000-0000000000a3', 'uji-donatur@contoh.test', 'Uji Donatur', '{ADMIN_DONATUR}', true)
  on conflict (id) do update set roles = excluded.roles, aktif = true;

insert into public.santri (id, "namaLengkap", nik, "tempatLahir", "tanggalLahir", "jenisKelamin", jenjang, kelas, "sekolahSekarang", "tahunMasuk", "statusPendaftaran")
  values ('uji-calon', 'Uji Calon', '9999000011112222', 'Bogor', '2014-01-01', 'IKHWAN', 'SMP', '7', 'Belum ditentukan', 2099, 'CALON');
insert into public.santri (id, "namaLengkap", nik, "tempatLahir", "tanggalLahir", "jenisKelamin", jenjang, kelas, "sekolahSekarang")
  values ('uji-lama', 'Uji Lama', '9999000011113333', 'Bogor', '2014-01-01', 'IKHWAN', 'SMP', '7', 'SMP X');
insert into public.documents (id, "santriId", kategori, "storagePath") values ('uji-dok', 'uji-calon', 'KARTU_KELUARGA', 'pendaftaran/uji-calon/x.jpg');
insert into storage.objects (bucket_id, name) values ('berkas', 'pendaftaran/uji-calon/x.jpg');
insert into public.pendaftaran_tautan ("tokenHash", "santriId", "berlakuSampai") values ('uji-hash', 'uji-calon', now() + interval '1 day');

create or replace function pg_temp.sebagai(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.pastikan(ok boolean, aturan text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'GAGAL: %', aturan; end if; end $$;

-- Nomor otomatis hanya untuk pendaftar; santri yang didata panitia langsung dianggap diterima.
select pg_temp.pastikan((select "nomorPendaftaran" ~ '^PSB-2099-[0-9]{4,}$' and "tanggalDaftar" is not null from public.santri where id = 'uji-calon'), 'calon mendapat nomor');
select pg_temp.pastikan((select "nomorPendaftaran" is null and "statusPendaftaran" = 'DITERIMA' from public.santri where id = 'uji-lama'), 'santri biasa tanpa nomor');

set local role authenticated;

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000a2'); -- Viewer
select pg_temp.pastikan(not exists (select 1 from public.santri where id = 'uji-calon'), 'Viewer tidak melihat calon');
select pg_temp.pastikan(exists (select 1 from public.santri where id = 'uji-lama'), 'Viewer tetap melihat santri');
select pg_temp.pastikan(not exists (select 1 from public.documents where id = 'uji-dok'), 'Viewer tidak melihat dokumen calon');
select pg_temp.pastikan(not exists (select 1 from storage.objects where name = 'pendaftaran/uji-calon/x.jpg'), 'Viewer tidak melihat berkas calon');
select pg_temp.pastikan(not exists (select 1 from public.pengaturan where kunci = 'pendaftaran'), 'Viewer tidak membaca pengaturan');

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000a3'); -- Admin Donatur
select pg_temp.pastikan(not exists (select 1 from public.santri), 'Admin Donatur tidak melihat santri');
select pg_temp.pastikan(not exists (select 1 from storage.objects where name = 'pendaftaran/uji-calon/x.jpg'), 'Admin Donatur tidak melihat berkas calon');

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000a1'); -- Admin Santri
select pg_temp.pastikan(exists (select 1 from public.santri where id = 'uji-calon'), 'Admin Santri melihat calon');
select pg_temp.pastikan(exists (select 1 from storage.objects where name = 'pendaftaran/uji-calon/x.jpg'), 'Admin Santri membuka berkas calon');
select pg_temp.pastikan((select count(*) from public.pengaturan) = 1, 'Admin Santri hanya membaca pengaturan pendaftaran');
update public.pengaturan set nilai = '{"buka": true}' where kunci = 'pendaftaran';
select pg_temp.pastikan((select nilai->>'buka' = 'true' from public.pengaturan where kunci = 'pendaftaran'), 'Admin Santri membuka pendaftaran');
select pg_temp.pastikan((select not "izinNama" and not "izinFoto" from public.santri where id = 'uji-calon'), 'Izin website bawaannya tidak');
update public.santri set "izinNama" = true where id = 'uji-calon';
select pg_temp.pastikan((select "izinNama" from public.santri where id = 'uji-calon'), 'Admin Santri mencatat izin website');
update public.santri set "statusPendaftaran" = 'DITERIMA' where id = 'uji-calon';

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000a2'); -- Viewer, setelah diterima
select pg_temp.pastikan(exists (select 1 from public.santri where id = 'uji-calon'), 'Viewer melihat calon yang sudah diterima');
update public.santri set "izinFoto" = true where id = 'uji-calon';
select pg_temp.pastikan((select not "izinFoto" from public.santri where id = 'uji-calon'), 'Viewer tidak bisa mengubah izin website');

-- Tautan & pembatas hanya untuk server: pengguna yang login pun tidak boleh membacanya.
do $$ begin perform 1 from public.pendaftaran_tautan; raise exception 'GAGAL: tautan terbaca pengguna login';
exception when insufficient_privilege then null; end $$;
do $$ begin perform public.catat_percobaan_daftar('x', 1); raise exception 'GAGAL: pembatas bisa dipanggil pengguna login';
exception when insufficient_privilege then null; end $$;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.pastikan(not exists (select 1 from public.santri), 'Pengunjung tidak membaca santri');
do $$ begin insert into public.santri (id, "namaLengkap", nik) values ('x', 'x', '1'); raise exception 'GAGAL: pengunjung bisa menulis langsung ke santri';
exception when insufficient_privilege then null; when not_null_violation then raise exception 'GAGAL: insert lolos RLS'; end $$;

reset role;
do $$ begin raise notice 'RLS pendaftaran: semua sesuai'; end $$;
rollback;
