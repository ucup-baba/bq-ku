-- 0023: Izin wali untuk menampilkan nama dan foto santri di website, masing-masing terpisah dan bisa dicabut.
-- Bawaannya tidak: santri lama dianggap belum memberi izin sampai pengurus mencatatnya.
-- Aturan aksesnya ikut tabel santri (0005, 0010, 0020). Aman dijalankan ulang.

alter table public.santri
  add column if not exists "izinNama" boolean not null default false,
  add column if not exists "izinFoto" boolean not null default false,
  add column if not exists "izinDiubahAt" timestamptz,
  -- Kosong bila yang mengisi walinya sendiri lewat formulir pendaftaran.
  add column if not exists "izinDiubahOleh" uuid references public.profiles(id) on delete set null;

comment on column public.santri."izinNama" is 'Wali mengizinkan nama santri tampil di website';
comment on column public.santri."izinFoto" is 'Wali mengizinkan foto wajah santri tampil di website';
