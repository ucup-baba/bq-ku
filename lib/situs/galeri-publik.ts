import 'server-only';
import { cache } from 'react';
import { belumSiap } from '@/lib/db/pendaftaran-repo';
import { klienAnon } from '@/lib/supabase/anon';
import { fotoSchema } from '@/lib/validation/situs';
import type { Foto } from './isi';

export type FotoTampil = { id: string; foto: Foto; keterangan: string };

/** Foto yang dinyalakan dari dasbor dan sudah dipastikan izinnya. Kosong sebelum migrasi 0021 dijalankan. */
export const ambilGaleri = cache(async (): Promise<FotoTampil[]> => {
  const { data, error } = await klienAnon().from('situs_galeri_publik').select('id, foto, keterangan').order('urutan').order('createdAt', { ascending: false });
  if (error && !belumSiap(error)) throw new Error(`Gagal memuat galeri: ${error.message}`);
  return (data ?? []).flatMap(f => { const p = fotoSchema.safeParse(f.foto); return p.success ? [{ id: f.id as string, keterangan: f.keterangan as string, foto: p.data }] : []; });
});
