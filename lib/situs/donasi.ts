import type { JenisDonasi, Sapaan } from '@/lib/db/donatur-repo';
import { formatRupiah } from '@/lib/utils/terbilang';
import type { PilihanDonasi } from './isi';

/** Aturan alur donasi yang dipakai bersama oleh situs, API, dan dasbor. */
export type Langkah = 'pilih' | 'kirim' | 'kabari' | 'terima' | 'barang';
export type Warna = PilihanDonasi['warna'];

export const UNTUK = ['INFAK', 'ZAKAT', 'WAKAF'] as const;
export type Untuk = (typeof UNTUK)[number];
export const NAMA_UNTUK: Record<Untuk, string> = { INFAK: 'Infak & sedekah', ZAKAT: 'Zakat', WAKAF: 'Wakaf' };

export const PANGGILAN = ['Bapak', 'Ibu', 'Mas', 'Mbak'] as const;
export type Panggilan = (typeof PANGGILAN)[number] | '';
const SAPAAN: Record<Panggilan, Sapaan> = { Bapak: 'BAPAK', Ibu: 'IBU', Mas: 'SDR', Mbak: 'SDRI', '': 'BAPAK_IBU' };
export const sapaanDari = (p: Panggilan): Sapaan => SAPAAN[p];

/** Zakat ikut akad ZIS di buku donatur, jadi ditulis juga di keterangan karena penyalurannya berbeda dari infak. */
export const jenisDari = (u: Untuk): JenisDonasi => (u === 'WAKAF' ? 'WAKAF' : 'ZIS');
export const keteranganDari = (u: Untuk): string => (u === 'ZAKAT' ? 'Zakat' : '');

export const rupiah = (n: number) => `Rp${formatRupiah(n)}`;
export const angkaDari = (teks: string): number | null => Number(teks.replace(/\D/g, '').slice(0, 12)) || null;
export const berempat = (nomor: string) => nomor.replace(/(.{4})(?=.)/g, '$1 ');

/** 0812…, 812…, +62 812… menjadi 62812…; null bila bukan nomor HP Indonesia. */
export function nomorWa(teks: string): string | null {
  const angka = teks.replace(/\D/g, '').replace(/^620/, '62').replace(/^0/, '62').replace(/^8/, '628');
  return /^628\d{7,11}$/.test(angka) ? angka : null;
}

/** Titik huruf "j" ikut warna nominal yang dipilih; dua titik lain menyesuaikan supaya tidak kembar. */
export const TITIK: Record<Warna, [Warna, Warna, Warna]> = {
  limau: ['biru', 'limau', 'oranye'], oranye: ['biru', 'oranye', 'limau'], biru: ['oranye', 'biru', 'limau'], mint: ['biru', 'mint', 'oranye'],
};

const PANGGIL: Record<Panggilan, string> = { Bapak: 'Pak', Ibu: 'Bu', Mas: 'Mas', Mbak: 'Mbak', '': '' };
/** "Bu Rini" untuk judul terima kasih; kosong bila namanya tidak diisi. */
export function namaPanggil(p: Panggilan, nama: string): string {
  const depan = nama.trim().split(/\s+/)[0];
  return depan ? [PANGGIL[p], depan].filter(Boolean).join(' ') : '';
}
