import type { SupabaseClient } from '@supabase/supabase-js';
import { GalatSitus, lemparGalat } from '@/lib/situs/api';
import { berkasGambar, BUCKET_SITUS, LEBAR_GAMBAR } from '@/lib/situs/gambar';
import type { Foto } from '@/lib/situs/isi';
import { slugBebas, slugDari, waktuTerbit, type KategoriKabar } from '@/lib/situs/kabar';
import { fotoTulisan, ringkasanDari } from '@/lib/situs/tulisan';
import type { MasukanKabar } from '@/lib/validation/kabar';

const UNIK_DILANGGAR = '23505';
const BUKAN_UUID = '22P02';
const TIDAK_ADA = 'Kabar ini tidak ditemukan. Mungkin sudah dihapus.';

export type BarisKabarRingkas = {
  id: string; slug: string; judul: string; kategori: KategoriKabar; sampul: Foto | null;
  status: 'DRAF' | 'TERBIT'; terbitPada: string | null; updatedAt: string;
};
export type BarisKabar = BarisKabarRingkas & {
  ringkasan: string; isi: string; tautanVideo: string | null; penulis: string | null; izinSantri: 'TIDAK_ADA' | 'SETUJU' | null;
};
const KOLOM_RINGKAS = 'id, slug, judul, kategori, sampul, status, terbitPada, updatedAt';
const KOLOM = `${KOLOM_RINGKAS}, ringkasan, isi, tautanVideo, penulis, izinSantri`;

/** Draf di atas (yang terakhir diubah dulu), lalu yang terbit dari yang terbaru. */
export async function daftarKabar(c: SupabaseClient): Promise<BarisKabarRingkas[]> {
  const { data, error } = await c.from('situs_kabar').select(KOLOM_RINGKAS).order('updatedAt', { ascending: false });
  if (error) lemparGalat(error, 'Gagal memuat kabar');
  const semua = data as BarisKabarRingkas[];
  return [
    ...semua.filter(k => k.status === 'DRAF'),
    ...semua.filter(k => k.status === 'TERBIT').sort((a, b) => Date.parse(b.terbitPada!) - Date.parse(a.terbitPada!)),
  ];
}

export async function satuKabar(c: SupabaseClient, id: string): Promise<BarisKabar> {
  const { data, error } = await c.from('situs_kabar').select(KOLOM).eq('id', id).maybeSingle();
  if (error && error.code !== BUKAN_UUID) lemparGalat(error, 'Gagal memuat kabar');
  if (!data) throw new GalatSitus(404, TIDAK_ADA);
  return data as BarisKabar;
}

async function slugUntuk(c: SupabaseClient, judul: string, kecualiId?: string): Promise<string> {
  const dasar = slugDari(judul);
  const { data, error } = await c.from('situs_kabar').select('id, slug').like('slug', `${dasar}%`);
  if (error) lemparGalat(error, 'Gagal memeriksa alamat kabar');
  return slugBebas(dasar, (data as { id: string; slug: string }[]).filter(k => k.id !== kecualiId).map(k => k.slug));
}
/** Ringkasan yang dikosongkan diisi dari paragraf pertama, supaya kartu dan hasil pencarian tidak kosong. */
const denganRingkasan = (m: MasukanKabar) => ({ ...m, ringkasan: m.ringkasan || ringkasanDari(m.isi) });

export async function buatKabar(c: SupabaseClient, m: MasukanKabar, oleh: string): Promise<BarisKabar> {
  for (let coba = 0; ; coba++) {
    const slug = await slugUntuk(c, m.judul);
    const { data, error } = await c.from('situs_kabar').insert({ ...denganRingkasan(m), slug, createdBy: oleh }).select(KOLOM).single();
    // Dua orang menyimpan judul yang sama pada saat bersamaan: coba sekali lagi dengan akhiran berikutnya.
    if (error?.code === UNIK_DILANGGAR && coba === 0) continue;
    if (error) lemparGalat(error, 'Gagal menyimpan kabar');
    return data as BarisKabar;
  }
}

/** Selama belum pernah terbit, alamatnya mengikuti judul. Sesudah terbit alamatnya tetap, supaya tautan yang tersebar tidak mati. */
export async function ubahKabar(c: SupabaseClient, id: string, m: MasukanKabar): Promise<BarisKabar> {
  const lama = await satuKabar(c, id);
  const slug = lama.terbitPada || slugDari(m.judul) === slugDari(lama.judul) ? lama.slug : await slugUntuk(c, m.judul, id);
  const { data, error } = await c.from('situs_kabar').update({ ...denganRingkasan(m), slug }).eq('id', id).select(KOLOM).maybeSingle();
  if (error) lemparGalat(error, 'Gagal menyimpan kabar');
  if (!data) throw new GalatSitus(404, TIDAK_ADA);
  const baru = data as BarisKabar, dipakai = new Set(gambarKabar(baru));
  await hapusGambar(c, gambarKabar(lama).filter(p => !dipakai.has(p)));
  return baru;
}

export async function terbitkanKabar(c: SupabaseClient, id: string, m: { izinSantri: 'TIDAK_ADA' | 'SETUJU'; tanggal: string }): Promise<BarisKabar> {
  const lama = await satuKabar(c, id);
  if (!lama.isi && !lama.tautanVideo) throw new GalatSitus(400, 'Tulisannya masih kosong. Isi dulu sebelum diterbitkan.');
  const terbitPada = waktuTerbit(m.tanggal, new Date(), lama.terbitPada);
  const { data, error } = await c.from('situs_kabar').update({ status: 'TERBIT', terbitPada, izinSantri: m.izinSantri }).eq('id', id).select(KOLOM).single();
  if (error) lemparGalat(error, 'Gagal menerbitkan kabar');
  return data as BarisKabar;
}

export async function tarikKabar(c: SupabaseClient, id: string): Promise<BarisKabar> {
  const { data, error } = await c.from('situs_kabar').update({ status: 'DRAF' }).eq('id', id).select(KOLOM).maybeSingle();
  if (error) lemparGalat(error, 'Gagal menarik kabar');
  if (!data) throw new GalatSitus(404, TIDAK_ADA);
  return data as BarisKabar;
}

/** Hanya draf yang bisa dihapus, supaya kabar yang sedang dibaca orang tidak hilang karena salah tekan. */
export async function hapusKabar(c: SupabaseClient, id: string): Promise<void> {
  const lama = await satuKabar(c, id);
  if (lama.status !== 'DRAF') throw new GalatSitus(409, 'Tarik dulu kabarnya dari situs, baru bisa dihapus.');
  const { data, error } = await c.from('situs_kabar').delete().eq('id', id).eq('status', 'DRAF').select('id');
  if (error) lemparGalat(error, 'Gagal menghapus kabar');
  if (data.length > 0) await hapusGambar(c, gambarKabar(lama));
}

const gambarKabar = (k: { sampul: Foto | null; isi: string }) => [...(k.sampul ? [k.sampul.path] : []), ...fotoTulisan(k.isi)];

export async function simpanGambar(c: SupabaseClient, path: string, isi: { lebar: number; webp: Buffer }[]): Promise<void> {
  const hasil = await Promise.all(isi.map(g => c.storage.from(BUCKET_SITUS)
    .upload(berkasGambar(path, g.lebar), g.webp, { contentType: 'image/webp', cacheControl: '31536000', upsert: false })));
  const gagal = hasil.find(h => h.error)?.error;
  if (!gagal) return;
  await hapusGambar(c, [path]);
  if (/bucket not found/i.test(gagal.message)) throw new GalatSitus(503, 'Bagian Website belum siap. Jalankan dulu migrasi 0021 di Supabase.');
  throw new Error(`Gagal menyimpan gambar: ${gagal.message}`);
}

/** Dipanggil sesudah datanya tersimpan; berkas yang gagal terhapus tidak menggagalkan penyimpanan. */
export async function hapusGambar(c: SupabaseClient, path: string[]): Promise<void> {
  if (path.length === 0) return;
  const { error } = await c.storage.from(BUCKET_SITUS).remove(path.flatMap(p => LEBAR_GAMBAR.map(l => berkasGambar(p, l))));
  if (error) console.error('Gambar situs gagal dihapus:', error.message);
}
