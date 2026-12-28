import type { Foto } from './isi';

export const KATEGORI_KABAR = ['CERITA', 'KEGIATAN', 'KAJIAN', 'PENGUMUMAN'] as const;
export type KategoriKabar = (typeof KATEGORI_KABAR)[number];
export const NAMA_KATEGORI: Record<KategoriKabar, string> = { CERITA: 'Cerita', KEGIATAN: 'Kegiatan', KAJIAN: 'Kajian', PENGUMUMAN: 'Pengumuman' };

export type KabarRingkas = {
  id: string; slug: string; judul: string; ringkasan: string; kategori: KategoriKabar;
  sampul: Foto | null; tautanVideo: string | null; terbitPada: string;
};
export type Kabar = KabarRingkas & { isi: string; penulis: string | null; updatedAt: string };

/** Alamat dari judul. Kata terakhir yang terpotong dibuang supaya alamatnya tidak berakhir di tengah kata. */
export function slugDari(judul: string, maks = 80): string {
  const s = judul.normalize('NFKD').replace(/[\u0300-\u036f'’`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length <= maks) return s || 'kabar';
  const potong = s.slice(0, maks + 1);
  return potong.slice(0, potong.lastIndexOf('-') > 0 ? potong.lastIndexOf('-') : maks);
}

/** `dasar`, `dasar-2`, `dasar-3`, … yang belum dipakai. */
export function slugBebas(dasar: string, terpakai: Iterable<string>): string {
  const ada = new Set(terpakai);
  for (let n = 1; ; n++) {
    const s = n === 1 ? dasar : `${dasar}-${n}`;
    if (!ada.has(s)) return s;
  }
}

const WIB = 'Asia/Jakarta';
export const tanggalKabar = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { timeZone: WIB, day: 'numeric', month: 'long', year: 'numeric' });
/** Tanggal WIB sebagai yyyy-mm-dd, bentuk yang dipakai isian tanggal. */
export const tanggalIsian = (iso: string | Date) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: WIB });
export const tahunKabar = (iso: string) => tanggalIsian(iso).slice(0, 4);

/**
 * Waktu terbit dari tanggal yang dipilih. Hari ini = sekarang juga; hari lain = pukul 07.00 WIB.
 * Kabar yang tanggalnya tidak diubah mempertahankan jam terbitnya, supaya urutannya tidak bergeser.
 */
export function waktuTerbit(tanggal: string, kini: Date, sebelumnya: string | null = null): string {
  if (sebelumnya && tanggalIsian(sebelumnya) === tanggal && new Date(sebelumnya) <= kini) return sebelumnya;
  return tanggal === tanggalIsian(kini) ? kini.toISOString() : new Date(`${tanggal}T07:00:00+07:00`).toISOString();
}

export type StatusTayang = 'DRAF' | 'TERJADWAL' | 'TAYANG';
export function statusTayang(k: { status: 'DRAF' | 'TERBIT'; terbitPada: string | null }, kini = new Date()): StatusTayang {
  if (k.status === 'DRAF' || !k.terbitPada) return 'DRAF';
  return new Date(k.terbitPada) > kini ? 'TERJADWAL' : 'TAYANG';
}
