import type { SupabaseClient } from '@supabase/supabase-js';
import { hapusGambar } from '@/lib/db/situs-repo';
import { GalatSitus, lemparGalat } from '@/lib/situs/api';
import type { Foto } from '@/lib/situs/isi';

export type FotoGaleri = { id: string; foto: Foto; keterangan: string; urutan: number; tampil: boolean; izin: boolean };
const KOLOM = 'id, foto, keterangan, urutan, tampil, izin';
const TIDAK_ADA = 'Foto ini tidak ditemukan. Mungkin sudah dihapus.';

export async function daftarGaleri(c: SupabaseClient): Promise<FotoGaleri[]> {
  const { data, error } = await c.from('situs_galeri').select(KOLOM).order('urutan').order('createdAt', { ascending: false });
  if (error) lemparGalat(error, 'Gagal memuat galeri');
  return data as FotoGaleri[];
}

/** Foto baru masuk di paling depan dan belum tampil di situs. */
export async function tambahFoto(c: SupabaseClient, foto: Foto, oleh: string): Promise<FotoGaleri> {
  const { data: depan, error: galat } = await c.from('situs_galeri').select('urutan').order('urutan').limit(1);
  if (galat) lemparGalat(galat, 'Gagal memuat galeri');
  const { data, error } = await c.from('situs_galeri').insert({ foto, urutan: (depan?.[0]?.urutan ?? 1) - 1, createdBy: oleh }).select(KOLOM).single();
  if (error) lemparGalat(error, 'Gagal menyimpan foto');
  return data as FotoGaleri;
}

export async function ubahFoto(c: SupabaseClient, id: string, p: { keterangan?: string; tampil?: boolean; izin?: true }): Promise<FotoGaleri> {
  const { data, error } = await c.from('situs_galeri').update(p).eq('id', id).select(KOLOM).maybeSingle();
  if (error) lemparGalat(error, 'Gagal menyimpan foto');
  if (!data) throw new GalatSitus(404, TIDAK_ADA);
  return data as FotoGaleri;
}

export async function hapusFoto(c: SupabaseClient, id: string): Promise<void> {
  const { data, error } = await c.from('situs_galeri').delete().eq('id', id).select('foto');
  if (error) lemparGalat(error, 'Gagal menghapus foto');
  if (!data.length) throw new GalatSitus(404, TIDAK_ADA);
  await hapusGambar(c, [(data[0].foto as Foto).path]);
}

/** Foto yang tidak disebut (baru ditambahkan orang lain) dibiarkan di tempatnya. */
export async function urutkanGaleri(c: SupabaseClient, id: string[]): Promise<void> {
  const lama = new Map((await daftarGaleri(c)).map(f => [f.id, f.urutan]));
  const berubah = id.map((x, i) => ({ id: x, urutan: i })).filter(x => lama.has(x.id) && lama.get(x.id) !== x.urutan);
  const hasil = await Promise.all(berubah.map(x => c.from('situs_galeri').update({ urutan: x.urutan }).eq('id', x.id)));
  const gagal = hasil.find(h => h.error)?.error;
  if (gagal) lemparGalat(gagal, 'Gagal menyimpan urutan');
}
