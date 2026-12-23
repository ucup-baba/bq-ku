-- 0020: Pendaftaran calon santri dari halaman publik /pendaftaranbq.
-- Calon disimpan di tabel santri yang sama dengan tanda "statusPendaftaran" = 'CALON' dan baru
-- dihitung sebagai santri setelah DITERIMA. Santri yang sudah ada otomatis bertanda DITERIMA.
-- Halaman publik menulis lewat server (service role); anon tidak mendapat izin apa pun.
-- Butuh migrasi 0011 (tabel pengaturan). Aman dijalankan ulang.

begin;

-- =====================================================================
-- A. TANDA CALON DI TABEL SANTRI
-- =====================================================================
alter table public.santri add column if not exists "statusPendaftaran" text not null default 'DITERIMA';
alter table public.santri add column if not exists "nomorPendaftaran" text;
alter table public.santri add column if not exists "tanggalDaftar" timestamptz;
alter table public.santri add column if not exists "catatanPendaftaran" text;
alter table public.santri add column if not exists "diputuskanAt" timestamptz;
alter table public.santri add column if not exists "diputuskanOleh" uuid references public.profiles(id) on delete set null;

alter table public.santri drop constraint if exists santri_status_pendaftaran_valid;
alter table public.santri add constraint santri_status_pendaftaran_valid
  check ("statusPendaftaran" in ('CALON','DITERIMA','DITOLAK'));
create unique index if not exists santri_nomor_pendaftaran_key on public.santri ("nomorPendaftaran");
create index if not exists santri_status_pendaftaran_idx on public.santri ("statusPendaftaran");

-- Nomor pendaftaran "PSB-2027-0001" diisi database agar dua pendaftar bersamaan tidak bernomor sama.
create sequence if not exists public.nomor_pendaftaran_seq;
create or replace function public.isi_nomor_pendaftaran()
returns trigger language plpgsql security definer set search_path = public as $$
declare urut text;
begin
  if new."statusPendaftaran" = 'CALON' and new."nomorPendaftaran" is null then
    urut := nextval('public.nomor_pendaftaran_seq')::text;
    -- lpad memotong teks yang lebih panjang dari 4, jadi panjangnya mengikuti angka setelah 9999.
    new."nomorPendaftaran" := 'PSB-' || coalesce(new."tahunMasuk", extract(year from now())::int)
      || '-' || lpad(urut, greatest(4, length(urut)), '0');
    new."tanggalDaftar" := coalesce(new."tanggalDaftar", now());
  end if;
  return new;
end $$;
revoke all on function public.isi_nomor_pendaftaran() from public, anon, authenticated;
drop trigger if exists isi_nomor_pendaftaran on public.santri;
create trigger isi_nomor_pendaftaran before insert on public.santri
for each row execute function public.isi_nomor_pendaftaran();

-- =====================================================================
-- B. TAUTAN PRIBADI WALI & PEMBATAS PERCOBAAN (hanya server)
-- =====================================================================
-- Sengaja terpisah dari upload_tokens: tautan pendaftaran tidak boleh berlaku di /upload-mandiri,
-- yang langsung menandai berkas VERIFIED.
create table if not exists public.pendaftaran_tautan (
  "tokenHash" text primary key,
  "santriId" text not null references public.santri(id) on delete cascade,
  "berlakuSampai" timestamptz not null,
  "createdAt" timestamptz not null default now()
);
create index if not exists pendaftaran_tautan_santri_idx on public.pendaftaran_tautan ("santriId");
alter table public.pendaftaran_tautan enable row level security;
revoke all on public.pendaftaran_tautan from anon, authenticated;

create table if not exists public.pendaftaran_percobaan (
  id bigint generated always as identity primary key,
  jejak text not null,
  "createdAt" timestamptz not null default now()
);
create index if not exists pendaftaran_percobaan_idx on public.pendaftaran_percobaan (jejak, "createdAt");
alter table public.pendaftaran_percobaan enable row level security;
revoke all on public.pendaftaran_percobaan from anon, authenticated;

-- Catat satu percobaan; true = masih di bawah batas per jam. Jejak = hash jaringan, bukan alamat IP.
create or replace function public.catat_percobaan_daftar(p_jejak text, p_maks int)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.pendaftaran_percobaan where "createdAt" < now() - interval '1 day';
  insert into public.pendaftaran_percobaan (jejak) values (p_jejak);
  select count(*) into n from public.pendaftaran_percobaan
   where jejak = p_jejak and "createdAt" > now() - interval '1 hour';
  return n <= p_maks;
end $$;
revoke all on function public.catat_percobaan_daftar(text, int) from public, anon, authenticated;
grant execute on function public.catat_percobaan_daftar(text, int) to service_role;

-- =====================================================================
-- C. SAKLAR PENDAFTARAN (tabel pengaturan dari 0011)
-- =====================================================================
insert into public.pengaturan (kunci, nilai)
  values ('pendaftaran', '{"buka": false, "tahunMasuk": 2027, "kontakWa": null}'::jsonb)
  on conflict (kunci) do nothing;
drop policy if exists "pengaturan pendaftaran: baca" on public.pengaturan;
create policy "pengaturan pendaftaran: baca" on public.pengaturan for select to authenticated
  using (kunci = 'pendaftaran' and public.has_role('ADMIN_SANTRI'));
drop policy if exists "pengaturan pendaftaran: ubah" on public.pengaturan;
create policy "pengaturan pendaftaran: ubah" on public.pengaturan for update to authenticated
  using (kunci = 'pendaftaran' and public.has_role('ADMIN_SANTRI'))
  with check (kunci = 'pendaftaran' and public.has_role('ADMIN_SANTRI'));

-- =====================================================================
-- D. VIEWER (WALI) TIDAK BOLEH MELIHAT CALON
-- =====================================================================
drop policy if exists "santri: baca" on public.santri;
create policy "santri: baca" on public.santri for select to authenticated
  using (
    public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI') or public.has_role('PENGURUS')
    or (public.has_role('VIEWER') and "statusPendaftaran" = 'DITERIMA')
  );

drop policy if exists "documents: baca" on public.documents;
create policy "documents: baca" on public.documents for select to authenticated
  using (
    public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI')
    or (public.has_role('VIEWER') and exists (
      select 1 from public.santri s where s.id = documents."santriId" and s."statusPendaftaran" = 'DITERIMA'))
  );

create or replace function public.status_berkas_santri()
returns table ("santriId" text, kategori text, "statusVerifikasi" text)
language sql stable security definer set search_path = public as $$
  select d."santriId", d.kategori, d."statusVerifikasi"
  from public.documents d join public.santri s on s.id = d."santriId"
  where public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI') or public.has_role('PENGURUS')
     or (public.has_role('VIEWER') and s."statusPendaftaran" = 'DITERIMA');
$$;
revoke all on function public.status_berkas_santri() from public;
grant execute on function public.status_berkas_santri() to authenticated;

-- Berkas pendaftar tersimpan di pendaftaran/<santriId>/…; Viewer baru bisa membukanya setelah diterima.
drop policy if exists "berkas: baca" on storage.objects;
create policy "berkas: baca" on storage.objects for select to authenticated
  using (
    bucket_id = 'berkas'
    and (storage.foldername(name))[1] is distinct from 'surat'
    and (storage.foldername(name))[1] is distinct from 'lembaga'
    and (
      public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI')
      or (public.has_role('VIEWER') and (
        (storage.foldername(name))[1] is distinct from 'pendaftaran'
        or exists (select 1 from public.santri s
                    where s.id = (storage.foldername(name))[2] and s."statusPendaftaran" = 'DITERIMA')))
    )
  );

commit;
