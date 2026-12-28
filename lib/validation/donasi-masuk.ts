import { z } from 'zod';
import { nomorWa, UNTUK } from '@/lib/situs/donasi';
import { sapaanEnum } from '@/lib/validation/donatur';

/** Kabar "sudah transfer" dari situs. `id` dibuat browser donatur, supaya kiriman ulang tidak tercatat dua kali. */
export const kabarDonasiSchema = z.object({
  id: z.uuid('Muat ulang halaman, lalu kirim lagi'),
  nama: z.string().trim().max(100, 'Namanya terlalu panjang').transform(v => v.replace(/\s+/g, ' ')),
  sapaan: sapaanEnum,
  noWa: z.string().transform((v, ctx) => {
    const rapi = nomorWa(v);
    if (!rapi) ctx.addIssue({ code: 'custom', message: 'Nomornya belum pas. Contoh: 0812 3456 7890.' });
    return rapi ?? z.NEVER;
  }),
  nominal: z.number('Tulis nominalnya').int().min(1000, 'Nominalnya minimal Rp1.000').max(999_999_999_999, 'Nominalnya terlalu besar'),
  lewat: z.string().trim().max(40),
  untuk: z.enum(UNTUK),
});
export type MasukanKabarDonasi = z.infer<typeof kabarDonasiSchema>;

const berkas = { tiket: z.string().max(200), mime: z.string().max(60), ukuran: z.number().int().positive() };
export const tiketBuktiSchema = z.object(berkas);
export const konfirmasiBuktiSchema = z.object({ ...berkas, path: z.string().max(120) });

export const periksaKabarSchema = z.object({ status: z.enum(['BARU', 'TIDAK_KETEMU']) });
