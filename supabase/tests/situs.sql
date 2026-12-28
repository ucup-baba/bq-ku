-- Uji manual di SQL Editor setelah 0021. Semua perubahan dibatalkan di akhir (rollback).
-- Berhasil bila berakhir dengan pesan "RLS situs: semua sesuai"; galat pertama menyebut aturan yang bocor.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000b1', 'uji-rls-humas@contoh.test'),
  ('00000000-0000-4000-8000-0000000000b2', 'uji-rls-santri@contoh.test'),
  ('00000000-0000-4000-8000-0000000000b3', 'uji-rls-super@contoh.test');
insert into public.profiles (id, email, nama, roles, aktif) values
  ('00000000-0000-4000-8000-0000000000b1', 'uji-rls-humas@contoh.test', 'Uji Humas', '{HUMAS}', true),
  ('00000000-0000-4000-8000-0000000000b2', 'uji-rls-santri@contoh.test', 'Uji Santri', '{ADMIN_SANTRI}', true),
  ('00000000-0000-4000-8000-0000000000b3', 'uji-rls-super@contoh.test', 'Uji Super', '{SUPERADMIN}', true)
  on conflict (id) do update set roles = excluded.roles, aktif = true;

create or replace function pg_temp.sebagai(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.pastikan(ok boolean, aturan text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'GAGAL: %', aturan; end if; end $$;

set local role authenticated;

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000b1'); -- Humas
insert into public.situs_kabar (id, slug, judul, isi, kategori, status, "terbitPada", "izinSantri") values
  ('00000000-0000-4000-8000-00000000c001', 'uji-tayang', 'Uji tayang', 'Isi', 'CERITA', 'TERBIT', now() - interval '1 day', 'TIDAK_ADA'),
  ('00000000-0000-4000-8000-00000000c002', 'uji-draf', 'Uji draf', 'Isi', 'CERITA', 'DRAF', null, null),
  ('00000000-0000-4000-8000-00000000c003', 'uji-nanti', 'Uji nanti', 'Isi', 'CERITA', 'TERBIT', now() + interval '1 day', 'SETUJU');
insert into public.situs_galeri (foto, keterangan, tampil, izin) values
  ('{"path":"uji/1"}', 'uji tampil', true, true), ('{"path":"uji/2"}', 'uji tanpa izin', true, false), ('{"path":"uji/3"}', 'uji disimpan', false, true);
insert into storage.objects (bucket_id, name) values ('situs', 'gambar/uji/1280.webp');
do $$ begin insert into public.situs_kabar (slug, judul, kategori, status, "terbitPada") values ('uji-tanpa-izin', 'Uji', 'CERITA', 'TERBIT', now());
  raise exception 'GAGAL: kabar terbit tanpa menjawab soal santri';
exception when check_violation then null; end $$;
do $$ begin insert into storage.objects (bucket_id, name) values ('situs', 'rekening/uji/1280.webp'); raise exception 'GAGAL: Humas bisa mengganti gambar QRIS';
exception when insufficient_privilege then null; end $$;
select pg_temp.pastikan(public.simpan_isi_situs('uji', '{"teks": "dari humas"}'), 'Humas menyimpan isi halaman');
select pg_temp.pastikan((select nilai #>> '{uji,teks}' = 'dari humas' from public.pengaturan where kunci = 'situs'), 'isi halaman tersimpan');
select pg_temp.pastikan(exists (select 1 from public.pengaturan where kunci = 'situs_rekening'), 'Humas melihat rekening');
do $$ declare n int; begin
  update public.pengaturan set nilai = '{"rekening": []}' where kunci = 'situs_rekening'; get diagnostics n = row_count;
  perform pg_temp.pastikan(n = 0, 'Humas tidak bisa mengubah rekening');
end $$;
select pg_temp.pastikan(not exists (select 1 from public.santri), 'Humas tidak melihat data santri');
select pg_temp.pastikan(not exists (select 1 from public.donatur), 'Humas tidak melihat donatur');
select pg_temp.pastikan(not exists (select 1 from public.pengaturan where kunci not in ('situs', 'situs_rekening')), 'Humas tidak membaca pengaturan lain');
select pg_temp.pastikan(not exists (select 1 from storage.objects where bucket_id <> 'situs'), 'Humas hanya melihat berkas situs');

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000b2'); -- Admin Santri
select pg_temp.pastikan(not exists (select 1 from public.situs_kabar), 'Admin Santri tidak membaca draf kabar');
do $$ begin insert into public.situs_kabar (slug, judul, kategori) values ('uji-susup', 'Uji', 'CERITA'); raise exception 'GAGAL: Admin Santri bisa menulis kabar';
exception when insufficient_privilege then null; end $$;
do $$ begin insert into storage.objects (bucket_id, name) values ('situs', 'gambar/susup/1280.webp'); raise exception 'GAGAL: Admin Santri bisa mengunggah ke situs';
exception when insufficient_privilege then null; end $$;
select pg_temp.pastikan(not public.simpan_isi_situs('uji', '{"teks": "susup"}'), 'Admin Santri tidak mengubah isi halaman');

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000b3'); -- Superadmin
select pg_temp.pastikan((select count(*) from public.situs_kabar where slug like 'uji-%') = 3, 'Superadmin mengelola kabar');
insert into storage.objects (bucket_id, name) values ('situs', 'rekening/uji/1280.webp');
do $$ declare n int; begin
  update public.pengaturan set nilai = nilai where kunci = 'situs_rekening'; get diagnostics n = row_count;
  perform pg_temp.pastikan(n = 1, 'Superadmin mengubah rekening');
end $$;

-- Pengunjung: hanya view, dan view-nya hanya memuat yang tayang dan berizin.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.pastikan((select array_agg(slug) = array['uji-tayang'] from public.situs_kabar_publik where slug like 'uji-%'), 'Pengunjung hanya melihat kabar yang sudah tayang');
select pg_temp.pastikan((select array_agg(keterangan) = array['uji tampil'] from public.situs_galeri_publik where keterangan like 'uji%'), 'Pengunjung hanya melihat foto yang tampil dan berizin');
select pg_temp.pastikan((select count(*) = 1 and bool_and(isi #>> '{uji,teks}' = 'dari humas') from public.situs_isi_publik), 'Pengunjung membaca isi halaman');
do $$ begin perform 1 from public.situs_kabar; raise exception 'GAGAL: pengunjung membaca tabel kabar'; exception when insufficient_privilege then null; end $$;
do $$ begin perform 1 from public.situs_galeri; raise exception 'GAGAL: pengunjung membaca tabel galeri'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.simpan_isi_situs('uji', '{}'); raise exception 'GAGAL: pengunjung mengubah isi halaman'; exception when insufficient_privilege then null; end $$;
do $$ begin update public.situs_kabar_publik set judul = 'x'; raise exception 'GAGAL: pengunjung menulis lewat view'; exception when insufficient_privilege then null; end $$;
do $$ begin insert into storage.objects (bucket_id, name) values ('situs', 'gambar/x.webp'); raise exception 'GAGAL: pengunjung mengunggah'; exception when insufficient_privilege then null; end $$;

reset role;
do $$ begin raise notice 'RLS situs: semua sesuai'; end $$;
rollback;
