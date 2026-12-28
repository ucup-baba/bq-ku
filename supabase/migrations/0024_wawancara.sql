-- 0024: Wawancara calon santri dan tata tertib yang dibaca keluarga sebelum wawancara.
-- Keluarga mengisi dari tautan pribadinya lewat server (service role); anon tidak mendapat izin apa pun.
-- Isinya (ekonomi, kesehatan, catatan petugas) hanya untuk Superadmin dan Admin Santri.
-- Butuh migrasi 0020. Aman dijalankan ulang.

begin;

-- =====================================================================
-- A. TATA TERTIB: setiap perubahan menjadi versi baru, versi lama tidak bisa diubah
-- =====================================================================
create table if not exists public.tatib_santri (
  id uuid primary key default gen_random_uuid(),
  kelompok text not null check (kelompok in ('IKHWAN','AKHWAT')),
  judul text not null,
  -- [{ id, judul, pasal, inti: [teks], lengkap: [teks] }]
  butir jsonb not null check (jsonb_typeof(butir) = 'array'),
  "createdAt" timestamptz not null default now(),
  "createdBy" uuid references public.profiles(id) on delete set null
);
create index if not exists tatib_santri_terbaru_idx on public.tatib_santri (kelompok, "createdAt" desc);
alter table public.tatib_santri enable row level security;
revoke all on public.tatib_santri from anon, authenticated;
grant select, insert on public.tatib_santri to authenticated;

drop policy if exists "tatib: baca" on public.tatib_santri;
create policy "tatib: baca" on public.tatib_santri for select to authenticated
  using (public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI'));
drop policy if exists "tatib: tambah versi" on public.tatib_santri;
create policy "tatib: tambah versi" on public.tatib_santri for insert to authenticated
  with check ((public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI')) and "createdBy" = auth.uid());

-- =====================================================================
-- B. WAWANCARA: satu baris per calon
-- =====================================================================
create table if not exists public.wawancara (
  "santriId" text primary key references public.santri(id) on delete cascade,
  "versiFormulir" int not null default 1,
  -- Jawaban keluarga. Terkunci setelah dikirim; perubahan saat wawancara dicatat di kolom catatan.
  "jawabanOrtu" jsonb not null default '{}'::jsonb,
  "ortuDikirimAt" timestamptz,
  "jawabanAnak" jsonb not null default '{}'::jsonb,
  "anakDikirimAt" timestamptz,
  -- Versi tata tertib yang benar-benar dibaca keluarga.
  "tatibId" uuid references public.tatib_santri(id) on delete restrict,
  "jadwalAt" timestamptz,
  tempat text,
  -- { pertanyaan: { status, jawaban, catatan, oleh, nama, pada } }
  catatan jsonb not null default '{}'::jsonb,
  -- { akademik | ekonomi | tatib | saran: { pilihan, alasan, rupiah, oleh, nama, pada } }
  nilai jsonb not null default '{}'::jsonb,
  "selesaiAt" timestamptz,
  "selesaiOleh" uuid references public.profiles(id) on delete set null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
-- Satu petugas mendampingi satu keluarga dari awal sampai akhir; namanya juga dilihat keluarga.
alter table public.wawancara add column if not exists petugas text;
create index if not exists wawancara_jadwal_idx on public.wawancara ("jadwalAt");
alter table public.wawancara enable row level security;
revoke all on public.wawancara from anon, authenticated;
grant select on public.wawancara to authenticated;
grant insert ("santriId", "jadwalAt", tempat, petugas) on public.wawancara to authenticated;
-- Jawaban keluarga sengaja tidak termasuk: petugas tidak bisa menimpanya.
grant update ("jadwalAt", tempat, petugas, catatan, nilai, "selesaiAt", "selesaiOleh", "updatedAt") on public.wawancara to authenticated;

drop policy if exists "wawancara: baca" on public.wawancara;
create policy "wawancara: baca" on public.wawancara for select to authenticated
  using (public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI'));
drop policy if exists "wawancara: tambah" on public.wawancara;
create policy "wawancara: tambah" on public.wawancara for insert to authenticated
  with check (public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI'));
drop policy if exists "wawancara: ubah" on public.wawancara;
create policy "wawancara: ubah" on public.wawancara for update to authenticated
  using (public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI'))
  with check (public.has_role('SUPERADMIN') or public.has_role('ADMIN_SANTRI'));

-- Satu catatan digabung ke barisnya, jadi dua petugas yang mencatat bersamaan tidak saling menimpa.
-- p_isi null menghapus catatannya. false = wawancara sudah ditutup atau tidak boleh diakses.
create or replace function public.catat_wawancara(p_santri text, p_kolom text, p_kunci text, p_isi jsonb)
returns boolean language plpgsql security invoker set search_path = public as $$
declare isi jsonb;
begin
  if p_kolom not in ('catatan', 'nilai') then raise exception 'Kolom tidak dikenal'; end if;
  insert into public.wawancara ("santriId") values (p_santri) on conflict ("santriId") do nothing;
  if p_isi is not null then
    isi := p_isi || jsonb_build_object('oleh', auth.uid(), 'pada', now(),
      'nama', (select p.nama from public.profiles p where p.id = auth.uid()));
  end if;
  if p_kolom = 'catatan' then
    update public.wawancara set "updatedAt" = now(),
      catatan = case when isi is null then catatan - p_kunci else catatan || jsonb_build_object(p_kunci, isi) end
      where "santriId" = p_santri and "selesaiAt" is null;
  else
    update public.wawancara set "updatedAt" = now(),
      nilai = case when isi is null then nilai - p_kunci else nilai || jsonb_build_object(p_kunci, isi) end
      where "santriId" = p_santri and "selesaiAt" is null;
  end if;
  return found;
end $$;
revoke all on function public.catat_wawancara(text, text, text, jsonb) from public, anon;
grant execute on function public.catat_wawancara(text, text, text, jsonb) to authenticated;

-- Jawaban calon yang tidak diterima dihapus setelah satu tahun, dijalankan setiap ada wawancara baru.
create or replace function public.bersihkan_wawancara_lama()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.wawancara w using public.santri s
   where s.id = w."santriId" and s."statusPendaftaran" = 'DITOLAK' and s."diputuskanAt" < now() - interval '1 year';
  return null;
end $$;
revoke all on function public.bersihkan_wawancara_lama() from public, anon, authenticated;
drop trigger if exists bersihkan_wawancara_lama on public.wawancara;
create trigger bersihkan_wawancara_lama after insert on public.wawancara
for each statement execute function public.bersihkan_wawancara_lama();

-- =====================================================================
-- C. RAPOR sebagai jenis berkas baru
-- =====================================================================
alter table public.documents drop constraint if exists documents_kategori_check;
alter table public.documents add constraint documents_kategori_check
  check (kategori in ('KARTU_KELUARGA','AKTA_KELAHIRAN','KTP_ORTU','SKL_IJAZAH','KIP_PIP','KRM_PKH_KKS','SKTM','SERTIFIKAT_PRESTASI','LAINNYA','RAPOR_AKHIR','RAPOR_SEBELUM'));

commit;
