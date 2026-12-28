import { z } from 'zod';
import { MAKS_FILM } from '@/lib/situs/film';
import { fotoSchema } from './situs';

/** Kiriman dasbor Website selain isi halaman: galeri dan film. */
export const fotoBaruSchema = z.object({ foto: fotoSchema.refine(f => f.path.startsWith('gambar/'), 'Gambar tidak dikenal') });

export const ubahFotoSchema = z.object({
  keterangan: z.string().trim().max(200, 'Maksimal 200 huruf').optional(),
  tampil: z.boolean().optional(),
  izin: z.literal(true).optional(),
}).refine(d => Object.values(d).some(v => v !== undefined), 'Tidak ada yang diubah')
  .refine(d => d.tampil !== true || d.izin === true, { path: ['izin'], message: 'Pastikan dulu soal wajah santrinya' });

export const urutanSchema = z.object({ id: z.array(z.uuid()).min(1).max(1000) });

const ukuran = z.number().int().positive('Filmnya kosong').max(MAKS_FILM, 'Filmnya paling besar 15 MB');
export const tiketFilmSchema = z.object({ ukuran });
export const konfirmasiFilmSchema = z.object({ ukuran, path: z.string().regex(/^film\/[0-9a-f-]{36}\.mp4$/, 'Film tidak dikenal') });
