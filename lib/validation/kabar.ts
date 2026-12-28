import { z } from 'zod';
import { KATEGORI_KABAR } from '@/lib/situs/kabar';
import { fotoSchema } from './situs';

const kosongJadiNull = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} huruf`).transform(v => v || null);

export const kabarSchema = z.object({
  judul: z.string().trim().min(3, 'Judul minimal 3 huruf').max(200, 'Judul maksimal 200 huruf'),
  ringkasan: z.string().trim().max(400, 'Ringkasan maksimal 400 huruf').default(''),
  isi: z.string().trim().max(60_000, 'Tulisannya terlalu panjang').default(''),
  kategori: z.enum(KATEGORI_KABAR, 'Pilih jenis kabarnya'),
  sampul: fotoSchema.nullable().default(null),
  tautanVideo: kosongJadiNull(300).refine(v => !v || /^https:\/\/\S+$/.test(v), 'Tautan video harus diawali https://').default(null),
  penulis: kosongJadiNull(80).default(null),
});
export type MasukanKabar = z.output<typeof kabarSchema>;

export const terbitkanSchema = z.object({
  izinSantri: z.enum(['TIDAK_ADA', 'SETUJU'], 'Jawab dulu soal nama dan wajah santri'),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggalnya belum lengkap').refine(v => !Number.isNaN(Date.parse(v)), 'Tanggalnya tidak ada'),
});
