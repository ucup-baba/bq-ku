import type { Warna } from './donasi';

/** Ukuran dan kalimat pembantu untuk layar donasi. Pure, supaya bisa diuji tanpa browser. */
export const AKHIR_KATA = 'apa saja.';
export const SALINAN_MS = 2600;
export const MAKS_BUKTI = 10 * 1024 * 1024;
export const TIPE_BUKTI = ['image/jpeg', 'image/png', 'application/pdf'] as const;

/** Bulatan awal (tombol yang ditekan) yang membesar sampai menutup layar berikutnya. */
export const bulatan = (x: number, y: number, r: number): string => `circle(${r.toFixed(0)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px)`;

/** Jarak dari titik tekan ke sudut layar terjauh, supaya bulatannya benar-benar menutup layar. */
export const jariMenutup = (x: number, y: number, lebar: number, tinggi: number): number =>
  Math.hypot(Math.max(x, lebar - x), Math.max(y, tinggi - y)) + 10;

export function galatBukti(mime: string, ukuran: number): string | null {
  if (!(TIPE_BUKTI as readonly string[]).includes(mime)) return 'Buktinya harus foto JPG, PNG, atau PDF.';
  if (ukuran > MAKS_BUKTI) return 'Ukuran bukti maksimal 10 MB.';
  if (ukuran <= 0) return 'Berkasnya kosong. Pilih berkas lain.';
  return null;
}

/** Warna titik huruf "bisa jadi" untuk nominal tertentu; tanpa nominal dipakai pasangan oranye. */
export const TITIK_DEFAULT: Warna = 'oranye';
