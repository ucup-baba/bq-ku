import type { SupabaseClient } from '@supabase/supabase-js';
import { GalatSitus, lemparGalat } from '@/lib/situs/api';
import { hapusGambar } from '@/lib/db/situs-repo';
import { BUCKET_SITUS } from '@/lib/situs/gambar';
import { bacaIsi, bacaRekening, BAGIAN_ISI, type BagianIsi, type IsiSitus, type RekeningSitus } from '@/lib/situs/isi';

export type IsiDasbor = {
  isi: IsiSitus; rekening: RekeningSitus;
  /** Bagian yang sudah pernah disimpan; sisanya masih memakai isi bawaan. */
  tersimpan: BagianIsi[];
};
const BELUM_SIAP = 'Bagian Website belum siap. Jalankan dulu migrasi 0021 di Supabase.';

type Nilai = Record<string, unknown>;
async function mentah(c: SupabaseClient): Promise<{ situs: Nilai; situs_rekening: Nilai }> {
  const { data, error } = await c.from('pengaturan').select('kunci, nilai').in('kunci', ['situs', 'situs_rekening']);
  if (error) lemparGalat(error, 'Gagal memuat isi situs');
  const nilai = Object.fromEntries((data as { kunci: string; nilai: Nilai }[]).map(b => [b.kunci, b.nilai ?? {}]));
  if (!nilai.situs || !nilai.situs_rekening) throw new GalatSitus(503, BELUM_SIAP);
  return nilai as { situs: Nilai; situs_rekening: Nilai };
}

export async function ambilIsi(c: SupabaseClient): Promise<IsiDasbor> {
  const n = await mentah(c);
  return { isi: bacaIsi(n.situs), rekening: bacaRekening(n.situs_rekening), tersimpan: BAGIAN_ISI.filter(k => k in n.situs) };
}

/** Semua path foto dan film di dalam sebuah nilai, sedalam apa pun letaknya. */
export function berkasDalam(nilai: unknown): string[] {
  if (typeof nilai === 'string') return /^(gambar|rekening|film)\/[0-9a-f-]{36}(\.mp4)?$/.test(nilai) ? [nilai] : [];
  return nilai && typeof nilai === 'object' ? Object.values(nilai).flatMap(berkasDalam) : [];
}

/** Foto dan film yang tidak dipakai lagi. Yang masih dipakai bagian lain dibiarkan. */
async function bersihkan(c: SupabaseClient, lama: unknown, sekarang: unknown): Promise<void> {
  const dipakai = new Set(berkasDalam(sekarang)), sisa = [...new Set(berkasDalam(lama))].filter(p => !dipakai.has(p));
  await hapusGambar(c, sisa.filter(p => !p.startsWith('film/')));
  const film = sisa.filter(p => p.startsWith('film/'));
  if (film.length === 0) return;
  const { error } = await c.storage.from(BUCKET_SITUS).remove(film);
  if (error) console.error('Film situs gagal dihapus:', error.message);
}

export async function simpanBagian(c: SupabaseClient, bagian: BagianIsi, nilai: unknown): Promise<void> {
  const lama = (await mentah(c)).situs;
  const { data, error } = await c.rpc('simpan_isi_situs', { p_bagian: bagian, p_nilai: nilai });
  if (error) lemparGalat(error, 'Gagal menyimpan isi situs');
  if (data !== true) throw new GalatSitus(403, 'Kamu tidak punya hak mengubah isi situs.');
  await bersihkan(c, lama[bagian], { ...lama, [bagian]: nilai });
}

/** Kebijakan database juga hanya mengizinkan Superadmin; baris yang tidak berubah berarti ditolak. */
export async function simpanRekening(c: SupabaseClient, nilai: RekeningSitus, oleh: string): Promise<void> {
  const lama = (await mentah(c)).situs_rekening;
  const { data, error } = await c.from('pengaturan').update({ nilai, updatedAt: new Date().toISOString(), updatedBy: oleh }).eq('kunci', 'situs_rekening').select('kunci');
  if (error) lemparGalat(error, 'Gagal menyimpan rekening');
  if (!data?.length) throw new GalatSitus(403, 'Rekening hanya bisa diubah Superadmin.');
  await bersihkan(c, lama, nilai);
}
