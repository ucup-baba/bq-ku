import { z } from 'zod';
import { kelasCocokJenjang, normalizeWa, optionalText, santriBase } from './santri';
import { zodFieldErrors } from './errors';
import { KATEGORI_DAFTAR, UKURAN_MAKS } from '@/lib/pendaftaran/berkas';

/** Usia wajar calon SMP–SMA/SMK; menangkap salah ketik tahun (mis. tahun ini alih-alih tahun lahir). */
const USIA_MIN = 8;
const USIA_MAKS = 25;
const tahunLalu = (n: number) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return d.getTime(); };

const calon = santriBase
  .pick({ namaLengkap: true, namaPanggilan: true, nik: true, nisn: true, tempatLahir: true, jenisKelamin: true })
  .extend({
    tanggalLahir: z.string({ message: 'Tanggal lahir wajib diisi' }).min(1, 'Tanggal lahir wajib diisi').pipe(santriBase.shape.tanggalLahir)
      .refine(v => { const t = Date.parse(v); return Number.isNaN(t) || (t <= tahunLalu(USIA_MIN) && t >= tahunLalu(USIA_MAKS)); },
        'Periksa lagi tahun lahirnya'),
  });

const keluarga = santriBase
  .pick({ noKk: true, namaAyah: true, namaIbu: true, pekerjaanOrtu: true })
  .extend({
    statusSosial: z.enum(['REGULER', 'YATIM', 'PIATU', 'YATIM_PIATU', 'DHUAFA'], { message: 'Pilih salah satu' }),
    kontakWali: z.string({ message: 'Nomor WhatsApp wajib diisi' }).trim().min(1, 'Nomor WhatsApp wajib diisi').transform(normalizeWa)
      .refine(v => /^62\d{8,13}$/.test(v), 'Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890'),
    alamat: z.string({ message: 'Alamat rumah wajib diisi' }).trim().min(10, 'Tulis alamat lengkap: jalan, desa, kecamatan, kota'),
  });

const sekolah = santriBase
  .pick({ kelas: true, riwayatTahfidz: true })
  .extend({
    jenjang: z.enum(['SMP', 'SMA', 'SMK'], { message: 'Pilih jenjang yang dituju' }),
    asalSekolahSebelumnya: z.string({ message: 'Sekolah asal wajib diisi' }).trim().min(2, 'Sekolah asal wajib diisi'),
    sekolahSekarang: optionalText,
  });

const PESAN_KELAS = { path: ['kelas'], message: 'Kelas tidak sesuai jenjang (SMP 7–9, SMA/SMK 10–12)' };

export const LANGKAH_DAFTAR = [
  { id: 1, label: 'Calon santri', judul: 'Data calon santri', skema: calon },
  { id: 2, label: 'Keluarga', judul: 'Orang tua dan alamat', skema: keluarga },
  { id: 3, label: 'Sekolah', judul: 'Sekolah', skema: sekolah.refine(kelasCocokJenjang, PESAN_KELAS) },
  { id: 4, label: 'Berkas', judul: 'Foto berkas', skema: null },
  { id: 5, label: 'Periksa', judul: 'Periksa lalu kirim', skema: null },
] as const;
export type IdLangkahDaftar = (typeof LANGKAH_DAFTAR)[number]['id'];

const PANJANG_MAKS = 500;
export const pendaftaranSchema = calon.merge(keluarga).merge(sekolah)
  .extend({
    setuju: z.literal(true, { message: 'Centang pernyataan ini untuk mengirim' }),
    // Izin untuk website terpisah dari persetujuan pendaftaran, dan boleh tidak dicentang.
    izinNama: z.boolean().default(false), izinFoto: z.boolean().default(false),
  })
  .refine(kelasCocokJenjang, PESAN_KELAS)
  .superRefine((d, ctx) => {
    for (const [k, v] of Object.entries(d)) {
      if (typeof v === 'string' && v.length > PANJANG_MAKS) ctx.addIssue({ code: 'custom', path: [k], message: `Maksimal ${PANJANG_MAKS} huruf` });
    }
  })
  .transform(({ setuju: _setuju, sekolahSekarang, ...d }) => ({ ...d, sekolahSekarang: sekolahSekarang ?? 'Belum ditentukan' }));
export type DataPendaftaran = z.infer<typeof pendaftaranSchema>;

/** Galat satu langkah formulir, memakai skema yang sama dengan server. */
export function galatLangkah(id: IdLangkahDaftar, isian: Record<string, unknown>): Record<string, string> {
  const skema = LANGKAH_DAFTAR[id - 1].skema;
  const hasil = skema?.safeParse(isian);
  return !hasil || hasil.success ? {} : zodFieldErrors(hasil.error);
}

/** Langkah pertama yang memuat salah satu isian bergalat (mis. dari jawaban server). */
export function langkahGalat(fields: Record<string, string>): IdLangkahDaftar | null {
  const bentuk: [IdLangkahDaftar, Record<string, unknown>][] = [[1, calon.shape], [2, keluarga.shape], [3, sekolah.shape]];
  return bentuk.find(([, s]) => Object.keys(fields).some(f => f in s))?.[0] ?? null;
}

const token = z.string().regex(/^[\w-]{40,60}$/, 'Tautan tidak dikenal');
const kategori = z.enum(KATEGORI_DAFTAR, { message: 'Jenis berkas tidak dikenal' });
const mime = z.string().max(100);
const ukuran = z.number().int().positive().max(UKURAN_MAKS, 'Ukuran berkas maksimal 10 MB');
export const tiketBerkasSchema = z.object({ token, kategori, mime, ukuran });
export const konfirmasiBerkasSchema = tiketBerkasSchema.extend({ path: z.string().max(200) });

export const pengaturanPendaftaranSchema = z.object({
  buka: z.boolean(),
  tahunMasuk: z.number().int().min(2020, 'Tahun masuk tidak valid').max(2100, 'Tahun masuk tidak valid'),
  kontakWa: z.string().trim().transform(v => (v === '' ? null : normalizeWa(v))).nullable()
    .refine(v => v == null || /^62\d{8,13}$/.test(v), 'Nomor WhatsApp tidak valid'),
  daftarUlangSampai: z.string().trim().transform(v => v || null).nullable().default(null).refine(v => v == null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), 'Tanggalnya tidak valid'),
  daftarUlangTempat: z.string().trim().max(90, 'Maksimal 90 huruf').transform(v => v || null).nullable().default(null),
});

export const putusanSchema = z.object({
  status: z.enum(['CALON', 'DITERIMA', 'DITOLAK']),
  catatan: optionalText,
}).refine(d => d.status !== 'DITOLAK' || !!d.catatan, { path: ['catatan'], message: 'Tulis alasannya untuk catatan panitia' });

export const periksaBerkasSchema = z.object({
  status: z.enum(['VERIFIED', 'NEED_FIX', 'PENDING']),
  catatan: optionalText,
}).refine(d => d.status !== 'NEED_FIX' || !!d.catatan, { path: ['catatan'], message: 'Tulis apa yang perlu diperbaiki, wali akan membacanya' });
