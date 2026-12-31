-- 0025: Wawancara dipegang dua orang: pengurus yang bertanya kepada orang tua, dan petugas yang mencatat.
-- Butuh migrasi 0024. Aman dijalankan ulang. Data yang sudah ada tidak berubah.

begin;

alter table public.wawancara add column if not exists pengurus text;
grant insert (pengurus) on public.wawancara to authenticated;
grant update (pengurus) on public.wawancara to authenticated;

commit;

notify pgrst, 'reload schema';
