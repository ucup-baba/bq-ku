import type { KategoriKabar } from './kabar';
import type { Foto } from './isi';

/** Isian yang sedang diketik dititipkan di sini lalu dibaca halaman pratinjau, jadi tidak perlu disimpan dulu. */
const KUNCI = 'bq-pratinjau-kabar';
export type KabarPratinjau = { judul: string; ringkasan: string; isi: string; kategori: KategoriKabar; sampul: Foto | null; tautanVideo: string | null; penulis: string | null; terbitPada: string };

export function titipPratinjau(k: KabarPratinjau): void {
  try { sessionStorage.setItem(KUNCI, JSON.stringify(k)); } catch { /* pratinjau akan menampilkan pesan kosongnya */ }
}
export function ambilPratinjau(): KabarPratinjau | null {
  try { return JSON.parse(sessionStorage.getItem(KUNCI) ?? 'null'); } catch { return null; }
}
