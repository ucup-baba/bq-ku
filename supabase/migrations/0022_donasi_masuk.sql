-- 0022: Kabar donasi dari situs publik, untuk dicocokkan dengan mutasi bank di bagian Donatur.
-- Hanya server yang menulis kabar baru (lewat /api/situs-publik/donasi). Pengunjung tidak punya izin apa pun,
-- baik ke tabel maupun ke bukti transfernya.
-- Butuh migrasi 0004 (donasi) dan 0020 (pembatas percobaan). Aman dijalankan ulang.

begin;

-- =====================================================================
-- A. KABAR DONASI
-- =====================================================================
create table if not exists public.donasi_masuk (
  -- Dibuat di browser donatur, supaya kiriman ulang karena sinyal putus tidak tercatat dua kali.
  id uuid primary key,
  nama text not null default '' check (length(nama) <= 100),
  sapaan text not null default 'BAPAK_IBU' check (sapaan in ('BAPAK','IBU','SDR','SDRI','BAPAK_IBU')),
  "noWa" text not null check ("noWa" ~ '^628[0-9]{7,11}$'),
  nominal bigint not null check (nominal between 1 and 999999999999),
  lewat text not null default '' check (length(lewat) <= 40),
  untuk text not null check (untuk in ('INFAK','ZAKAT','WAKAF')),
  bukti text,
  status text not null default 'BARU' check (status in ('BARU','COCOK','TIDAK_KETEMU')),
  "donasiId" text references public.donasi(id) on delete set null,
  "diperiksaOleh" uuid references public.profiles(id) on delete set null,
  "diperiksaPada" timestamptz,
  "createdAt" timestamptz not null default now()
);
create index if not exists donasi_masuk_status_idx on public.donasi_masuk (status, "createdAt" desc);

alter table public.donasi_masuk enable row level security;
revoke all on public.donasi_masuk from anon, authenticated;
grant select on public.donasi_masuk to authenticated;
-- Isian donatur tidak bisa diubah dari dasbor, hanya hasil pemeriksaannya.
grant update (status, "donasiId", "diperiksaOleh", "diperiksaPada") on public.donasi_masuk to authenticated;
grant select, insert, update, delete on public.donasi_masuk to service_role;

drop policy if exists "donasi_masuk: baca" on public.donasi_masuk;
create policy "donasi_masuk: baca" on public.donasi_masuk for select to authenticated
  using (public.has_role('SUPERADMIN') or public.has_role('ADMIN_DONATUR'));
drop policy if exists "donasi_masuk: periksa" on public.donasi_masuk;
create policy "donasi_masuk: periksa" on public.donasi_masuk for update to authenticated
  using (public.has_role('SUPERADMIN') or public.has_role('ADMIN_DONATUR'))
  with check (public.has_role('SUPERADMIN') or public.has_role('ADMIN_DONATUR'));

-- =====================================================================
-- B. BUKTI TRANSFER (bucket privat, diunggah lewat tiket dari server)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bukti-donasi', 'bukti-donasi', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists "bukti donasi: baca" on storage.objects;
create policy "bukti donasi: baca" on storage.objects for select to authenticated
  using (bucket_id = 'bukti-donasi' and (public.has_role('SUPERADMIN') or public.has_role('ADMIN_DONATUR')));

commit;
