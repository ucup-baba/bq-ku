import type { Langkah } from '@/lib/situs/donasi';
import type { Foto, PilihanDonasi, RekeningSitus } from '@/lib/situs/isi';

export type PropsDonasi = {
  pilihan: PilihanDonasi[]; rekening: RekeningSitus['rekening']; qris: Foto | null; barang: string[];
  fotoBebas: Foto | null; fotoBarang: Foto | null; guna: string; wa: string; alamat: string; peta: string;
  /** Alamat situs Perpus BQ, dan alamat halaman ini untuk dibagikan. Null bila hostnya belum diatur. */
  perpus: string | null; alamatDonasi: string | null;
};
export type PosisiLayar = 'aktif' | 'lama';
export type Pindah = (ke: Langkah, dari?: Element | null) => void;
