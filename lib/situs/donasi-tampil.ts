import type { Langkah, Warna } from './donasi';

/** Hitungan dan pilihan warna layar donasi, tanpa DOM supaya bisa dites. */
export type Titik = { x: number; y: number; r: number };

export const LANGKAH: Langkah[] = ['pilih', 'kirim', 'kabari', 'terima', 'barang'];
/** Layar sebelumnya, dipakai tombol Kembali bila halaman dibuka langsung di tengah alur. */
export const INDUK: Partial<Record<Langkah, Langkah>> = { kirim: 'pilih', kabari: 'kirim', barang: 'pilih' };
/** Warna yang lewat sebagai garis tipis saat pindah ke layar itu. */
export const RIAK: Record<Langkah, Warna> = { pilih: 'biru', kirim: 'oranye', kabari: 'limau', terima: 'limau', barang: 'mint' };

export const bulatan = ({ x, y }: Titik, r: number): string => `circle(${r.toFixed(0)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px)`;

/** Jarak dari titik tekan ke sudut layar terjauh, supaya lingkarannya benar-benar menutup layar. */
export const jariMenutup = ({ x, y }: Titik, lebar: number, tinggi: number): number =>
  Math.hypot(Math.max(x, lebar - x), Math.max(y, tinggi - y)) + 10;

export const MAKS_BUKTI = 10 * 1024 * 1024;
export const TIPE_BUKTI = 'image/jpeg,image/png,application/pdf';

export function galatBukti(mime: string, ukuran: number): string | null {
  if (!TIPE_BUKTI.split(',').includes(mime)) return 'Buktinya harus foto JPG, PNG, atau PDF.';
  if (ukuran > MAKS_BUKTI) return 'Ukuran bukti paling besar 10 MB.';
  if (ukuran <= 0) return 'Berkasnya kosong. Pilih berkas lain.';
  return null;
}
