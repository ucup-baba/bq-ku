-- 0021: Situs publik Baitul Qowwam: kabar, galeri, isi halaman, rekening donasi, dan peran HUMAS.
-- Pengunjung hanya membaca lewat view di bagian E. View berjalan dengan hak pemiliknya, jadi daftar
-- kolom dan syarat `where` di sana adalah batas privasinya, sama seperti migrasi 0014.
-- Butuh migrasi 0011 (tabel pengaturan) dan 0013 (daftar peran). Aman dijalankan ulang.

begin;

-- =====================================================================
-- A. PERAN HUMAS
-- =====================================================================
alter table public.profiles drop constraint if exists profiles_roles_valid;
alter table public.allowed_emails drop constraint if exists allowed_emails_roles_valid;
alter table public.profiles add constraint profiles_roles_valid
  check (roles <@ array['SUPERADMIN','PENGURUS','ADMIN_SANTRI','ADMIN_DONATUR','PUSTAKAWAN','HUMAS','VIEWER']::text[]);
alter table public.allowed_emails add constraint allowed_emails_roles_valid
  check (roles <@ array['SUPERADMIN','PENGURUS','ADMIN_SANTRI','ADMIN_DONATUR','PUSTAKAWAN','HUMAS','VIEWER']::text[]);

create or replace function public.kelola_situs()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('SUPERADMIN') or public.has_role('HUMAS');
$$;
revoke all on function public.kelola_situs() from public, anon;
grant execute on function public.kelola_situs() to authenticated;

-- =====================================================================
-- B. KABAR & GALERI
-- =====================================================================
create table if not exists public.situs_kabar (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 200),
  judul text not null check (btrim(judul) <> '' and length(judul) <= 200),
  ringkasan text not null default '' check (length(ringkasan) <= 400),
  isi text not null default '' check (length(isi) <= 60000),
  kategori text not null check (kategori in ('CERITA','KEGIATAN','KAJIAN','PENGUMUMAN')),
  sampul jsonb,
  "tautanVideo" text check ("tautanVideo" ~ '^https://'),
  status text not null default 'DRAF' check (status in ('DRAF','TERBIT')),
  "terbitPada" timestamptz,
  penulis text check (length(penulis) <= 80),
  -- Jawaban sebelum terbit: tidak memuat nama/wajah santri, atau memuat dan walinya sudah setuju.
  "izinSantri" text check ("izinSantri" in ('TIDAK_ADA','SETUJU')),
  "createdAt" timestamptz not null default now(),
  "createdBy" uuid references public.profiles(id) on delete set null,
  "updatedAt" timestamptz not null default now(),
  constraint situs_kabar_syarat_terbit check (status = 'DRAF' or ("terbitPada" is not null and "izinSantri" is not null))
);
create index if not exists situs_kabar_terbit_idx on public.situs_kabar (kategori, "terbitPada" desc) where status = 'TERBIT';

create table if not exists public.situs_galeri (
  id uuid primary key default gen_random_uuid(),
  foto jsonb not null,
  keterangan text not null default '' check (length(keterangan) <= 200),
  urutan int not null default 0,
  tampil boolean not null default false,
  izin boolean not null default false,
  "createdAt" timestamptz not null default now(),
  "createdBy" uuid references public.profiles(id) on delete set null
);

alter table public.situs_kabar enable row level security;
alter table public.situs_galeri enable row level security;
revoke all on public.situs_kabar, public.situs_galeri from anon, authenticated;
grant select, insert, update, delete on public.situs_kabar, public.situs_galeri to authenticated;

drop policy if exists "situs_kabar: kelola" on public.situs_kabar;
create policy "situs_kabar: kelola" on public.situs_kabar for all to authenticated
  using (public.kelola_situs()) with check (public.kelola_situs());
drop policy if exists "situs_galeri: kelola" on public.situs_galeri;
create policy "situs_galeri: kelola" on public.situs_galeri for all to authenticated
  using (public.kelola_situs()) with check (public.kelola_situs());

create or replace function public.situs_kabar_sentuh()
returns trigger language plpgsql set search_path = public as $$
begin new."updatedAt" := now(); return new; end $$;
drop trigger if exists situs_kabar_sentuh on public.situs_kabar;
create trigger situs_kabar_sentuh before update on public.situs_kabar
  for each row execute function public.situs_kabar_sentuh();

-- =====================================================================
-- C. ISI HALAMAN & REKENING (tabel pengaturan dari 0011)
-- =====================================================================
-- Superadmin sudah boleh membaca dan mengubah semua kunci lewat kebijakan 0011.
insert into public.pengaturan (kunci, nilai) values
  ('situs', '{}'::jsonb),
  ('situs_rekening', '{"rekening": [], "qris": null}'::jsonb)
  on conflict (kunci) do nothing;

drop policy if exists "pengaturan situs: baca" on public.pengaturan;
create policy "pengaturan situs: baca" on public.pengaturan for select to authenticated
  using (kunci in ('situs', 'situs_rekening') and public.has_role('HUMAS'));
drop policy if exists "pengaturan situs: ubah" on public.pengaturan;
create policy "pengaturan situs: ubah" on public.pengaturan for update to authenticated
  using (kunci = 'situs' and public.has_role('HUMAS'))
  with check (kunci = 'situs' and public.has_role('HUMAS'));

-- Menyimpan satu bagian tanpa menimpa bagian lain yang sedang diubah orang lain. Tunduk pada RLS pemanggilnya.
create or replace function public.simpan_isi_situs(p_bagian text, p_nilai jsonb)
returns boolean language plpgsql security invoker set search_path = public as $$
begin
  update public.pengaturan
     set nilai = nilai || jsonb_build_object(p_bagian, p_nilai), "updatedAt" = now(), "updatedBy" = auth.uid()
   where kunci = 'situs';
  return found;
end $$;
revoke all on function public.simpan_isi_situs(text, jsonb) from public, anon;
grant execute on function public.simpan_isi_situs(text, jsonb) to authenticated;

-- =====================================================================
-- D. BUCKET FOTO & FILM (publik lewat URL)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('situs', 'situs', true, 15728640, array['image/webp', 'video/mp4'])
on conflict (id) do update set public = true, file_size_limit = 15728640, allowed_mime_types = array['image/webp', 'video/mp4'];

-- Gambar QRIS ada di folder rekening/: hanya Superadmin yang bisa menulis atau menimpanya.
drop policy if exists "situs: kelola" on storage.objects;
create policy "situs: kelola" on storage.objects for all to authenticated
  using (bucket_id = 'situs' and public.kelola_situs()
         and ((storage.foldername(name))[1] is distinct from 'rekening' or public.has_role('SUPERADMIN')))
  with check (bucket_id = 'situs' and public.kelola_situs()
         and ((storage.foldername(name))[1] is distinct from 'rekening' or public.has_role('SUPERADMIN')));

-- =====================================================================
-- E. VIEW PUBLIK
-- =====================================================================
create or replace view public.situs_kabar_publik with (security_invoker = false) as
select id, slug, judul, ringkasan, isi, kategori, sampul, "tautanVideo", "terbitPada", penulis, "updatedAt"
from public.situs_kabar
where status = 'TERBIT' and "terbitPada" <= now();

create or replace view public.situs_galeri_publik with (security_invoker = false) as
select id, foto, keterangan, urutan, "createdAt"
from public.situs_galeri
where tampil and izin;

-- Satu baris: semua isi halaman, rekening, dan apakah pendaftaran santri sedang dibuka.
create or replace view public.situs_isi_publik with (security_invoker = false) as
select
  coalesce((select nilai from public.pengaturan where kunci = 'situs'), '{}'::jsonb) as isi,
  coalesce((select nilai from public.pengaturan where kunci = 'situs_rekening'), '{}'::jsonb) as rekening,
  coalesce((select nilai -> 'buka' = 'true'::jsonb from public.pengaturan where kunci = 'pendaftaran'), false) as "pendaftaranBuka";

do $$
declare v text;
begin
  foreach v in array array['situs_kabar_publik', 'situs_galeri_publik', 'situs_isi_publik'] loop
    execute format('revoke all on public.%I from anon, authenticated', v);
    execute format('grant select on public.%I to anon, authenticated', v);
  end loop;
end $$;

commit;
