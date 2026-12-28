-- Uji manual di SQL Editor setelah 0022. Semua perubahan dibatalkan di akhir (rollback).
-- Berhasil bila berakhir dengan pesan "RLS donasi masuk: semua sesuai"; galat pertama menyebut aturan yang bocor.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000d1', 'uji-rls-donatur@contoh.test'),
  ('00000000-0000-4000-8000-0000000000d2', 'uji-rls-humas@contoh.test'),
  ('00000000-0000-4000-8000-0000000000d3', 'uji-rls-super@contoh.test'),
  ('00000000-0000-4000-8000-0000000000d4', 'uji-rls-pengurus@contoh.test');
insert into public.profiles (id, email, nama, roles, aktif) values
  ('00000000-0000-4000-8000-0000000000d1', 'uji-rls-donatur@contoh.test', 'Uji Donatur', '{ADMIN_DONATUR}', true),
  ('00000000-0000-4000-8000-0000000000d2', 'uji-rls-humas@contoh.test', 'Uji Humas', '{HUMAS}', true),
  ('00000000-0000-4000-8000-0000000000d3', 'uji-rls-super@contoh.test', 'Uji Super', '{SUPERADMIN}', true),
  ('00000000-0000-4000-8000-0000000000d4', 'uji-rls-pengurus@contoh.test', 'Uji Pengurus', '{PENGURUS}', true)
  on conflict (id) do update set roles = excluded.roles, aktif = true;

create or replace function pg_temp.sebagai(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.pastikan(ok boolean, aturan text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'GAGAL: %', aturan; end if; end $$;

-- Server mencatat kabar baru.
set local role service_role;
insert into public.donasi_masuk (id, nama, sapaan, "noWa", nominal, lewat, untuk, bukti) values
  ('00000000-0000-4000-8000-00000000e001', 'Uji', 'IBU', '6281200000000', 100000, 'QRIS', 'INFAK', '00000000-0000-4000-8000-00000000e001/uji.jpg');
insert into storage.objects (bucket_id, name) values ('bukti-donasi', '00000000-0000-4000-8000-00000000e001/uji.jpg');
do $$ begin insert into public.donasi_masuk (id, "noWa", nominal, untuk) values (gen_random_uuid(), '081200000000', 100000, 'INFAK');
  raise exception 'GAGAL: nomor WhatsApp yang belum dirapikan diterima';
exception when check_violation then null; end $$;

set local role authenticated;
select pg_temp.sebagai('00000000-0000-4000-8000-0000000000d1'); -- Admin Donatur
select pg_temp.pastikan((select count(*) = 1 from public.donasi_masuk where id = '00000000-0000-4000-8000-00000000e001'), 'Admin Donatur melihat kabar donasi');
select pg_temp.pastikan(exists (select 1 from storage.objects where bucket_id = 'bukti-donasi'), 'Admin Donatur melihat bukti transfer');
do $$ declare n int; begin
  update public.donasi_masuk set status = 'TIDAK_KETEMU', "diperiksaPada" = now() where id = '00000000-0000-4000-8000-00000000e001'; get diagnostics n = row_count;
  perform pg_temp.pastikan(n = 1, 'Admin Donatur menandai hasil pemeriksaan');
end $$;
do $$ begin update public.donasi_masuk set nominal = 1; raise exception 'GAGAL: isian donatur bisa diubah dari dasbor';
exception when insufficient_privilege then null; end $$;
do $$ begin insert into public.donasi_masuk (id, "noWa", nominal, untuk) values (gen_random_uuid(), '6281200000000', 1000, 'INFAK'); raise exception 'GAGAL: dasbor bisa membuat kabar donasi';
exception when insufficient_privilege then null; end $$;
do $$ begin insert into storage.objects (bucket_id, name) values ('bukti-donasi', 'susup.jpg'); raise exception 'GAGAL: dasbor bisa menaruh bukti transfer';
exception when insufficient_privilege then null; end $$;

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000d3'); -- Superadmin
select pg_temp.pastikan(exists (select 1 from public.donasi_masuk where id = '00000000-0000-4000-8000-00000000e001'), 'Superadmin melihat kabar donasi');

select pg_temp.sebagai('00000000-0000-4000-8000-0000000000d2'); -- Humas
select pg_temp.pastikan(not exists (select 1 from public.donasi_masuk), 'Humas tidak melihat kabar donasi');
select pg_temp.pastikan(not exists (select 1 from storage.objects where bucket_id = 'bukti-donasi'), 'Humas tidak melihat bukti transfer');
do $$ declare n int; begin
  update public.donasi_masuk set status = 'COCOK' where id = '00000000-0000-4000-8000-00000000e001'; get diagnostics n = row_count;
  perform pg_temp.pastikan(n = 0, 'Humas tidak bisa menandai kabar donasi');
end $$;
select pg_temp.sebagai('00000000-0000-4000-8000-0000000000d4'); -- Pengurus
select pg_temp.pastikan(not exists (select 1 from public.donasi_masuk), 'Pengurus tidak melihat kabar donasi');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin perform 1 from public.donasi_masuk; raise exception 'GAGAL: pengunjung membaca kabar donasi'; exception when insufficient_privilege then null; end $$;
do $$ begin insert into public.donasi_masuk (id, "noWa", nominal, untuk) values (gen_random_uuid(), '6281200000000', 1000, 'INFAK'); raise exception 'GAGAL: pengunjung menulis langsung ke tabel'; exception when insufficient_privilege then null; end $$;
select pg_temp.pastikan(not exists (select 1 from storage.objects where bucket_id = 'bukti-donasi'), 'Pengunjung tidak melihat bukti transfer');
do $$ begin insert into storage.objects (bucket_id, name) values ('bukti-donasi', 'susup.jpg'); raise exception 'GAGAL: pengunjung mengunggah tanpa tiket'; exception when insufficient_privilege then null; end $$;

reset role;
do $$ begin raise notice 'RLS donasi masuk: semua sesuai'; end $$;
rollback;
