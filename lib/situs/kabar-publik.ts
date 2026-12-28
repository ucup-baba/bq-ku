import 'server-only';
import { cache } from 'react';
import { belumSiap } from '@/lib/db/pendaftaran-repo';
import { klienAnon } from '@/lib/supabase/anon';
import { fotoSchema } from '@/lib/validation/situs';
import { ambilVideoKanal } from '@/lib/youtube/api';
import { gabungKajian, type BarisKajian } from './kajian';
import type { Kabar, KabarRingkas } from './kabar';

const KOLOM = 'id, slug, judul, ringkasan, kategori, sampul, tautanVideo, terbitPada';
const rapikan = <T extends { sampul: unknown }>(k: T) => ({ ...k, sampul: fotoSchema.safeParse(k.sampul).data ?? null });

/** Semua kabar yang sudah tayang, terbaru dulu, tanpa isi tulisannya. Kosong sebelum migrasi 0021 dijalankan. */
export const ambilDaftarKabar = cache(async (): Promise<KabarRingkas[]> => {
  const { data, error } = await klienAnon().from('situs_kabar_publik').select(KOLOM).order('terbitPada', { ascending: false });
  if (error && !belumSiap(error)) throw new Error(`Gagal memuat kabar: ${error.message}`);
  return ((data ?? []) as KabarRingkas[]).map(rapikan);
});

export const ambilKabar = cache(async (slug: string): Promise<Kabar | null> => {
  const { data, error } = await klienAnon().from('situs_kabar_publik').select(`${KOLOM}, isi, penulis, updatedAt`).eq('slug', slug).maybeSingle();
  if (error && !belumSiap(error)) throw new Error(`Gagal memuat kabar: ${error.message}`);
  return data ? rapikan(data as Kabar) : null;
});

/** Tulisan kajian dan video kanal dalam satu daftar. YouTube yang sedang gagal tidak boleh menjatuhkan halamannya. */
export const ambilKajian = cache(async (): Promise<BarisKajian[]> => {
  const [kabar, video] = await Promise.all([
    ambilDaftarKabar(),
    ambilVideoKanal().catch((e: unknown) => { console.error('Video kajian tidak termuat:', e); return null; }),
  ]);
  return gabungKajian(kabar, video ?? []);
});
