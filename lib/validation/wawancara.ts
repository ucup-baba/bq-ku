import { z } from 'zod';
import { optionalText } from './santri';
import { waktuJadwal } from '@/lib/wawancara/jadwal';
import { PENILAIAN } from '@/lib/wawancara/nilai';
import { PERTANYAAN } from '@/lib/wawancara/pertanyaan';

export const jawabanKeluargaSchema = z.object({
  token: z.string().regex(/^[\w-]{40,60}$/, 'Tautan tidak dikenal'),
  bagian: z.enum(['ortu', 'anak']),
  tatibId: z.uuid().nullable(),
  // Isinya diperiksa per pertanyaan oleh periksaBagian; kunci yang tidak dikenal dibuang di sana.
  jawaban: z.record(z.string().max(60), z.unknown()),
});

const nama = (kosong: string) => z.string({ message: kosong }).trim().transform(v => v.replace(/\s+/g, ' ')).pipe(z.string().min(2, kosong).max(80, 'Maksimal 80 huruf'));
export const jadwalSchema = z.object({
  tanggal: z.string().min(1, 'Pilih tanggalnya'),
  jam: z.string().min(1, 'Pilih jamnya'),
  tempat: z.string({ message: 'Tempat wajib diisi' }).trim().min(3, 'Tulis tempatnya').max(150, 'Maksimal 150 huruf'),
  pengurus: nama('Tulis nama pengurusnya'),
  petugas: nama('Tulis nama petugasnya'),
}).transform((d, ctx) => {
  const jadwalAt = waktuJadwal(d.tanggal, d.jam);
  if (!jadwalAt) { ctx.addIssue({ code: 'custom', path: [d.tanggal ? 'jam' : 'tanggal'], message: 'Tanggal atau jamnya tidak valid' }); return z.NEVER; }
  if (d.pengurus.toLowerCase() === d.petugas.toLowerCase()) { ctx.addIssue({ code: 'custom', path: ['petugas'], message: 'Pengurus dan petugasnya harus dua orang' }); return z.NEVER; }
  return { jadwalAt, tempat: d.tempat, pengurus: d.pengurus, petugas: d.petugas };
});

const ID = new Set(PERTANYAAN.map(p => p.id));
const teks = z.string().trim().max(1000, 'Maksimal 1.000 huruf').optional();
const catatanSchema = z.object({
  kolom: z.literal('catatan'),
  kunci: z.string().max(80).refine(k => ID.has(k) || /^tatib:[\w-]{1,60}$/.test(k), 'Pertanyaan tidak dikenal'),
  isi: z.object({ status: z.enum(['COCOK', 'BERUBAH']).optional(), jawaban: teks, catatan: teks }).nullable()
    // Catatan yang isinya dikosongkan sama dengan belum ditanyakan.
    .transform(i => (i && (i.status || i.jawaban || i.catatan) ? i : null)),
});
const nilaiSchema = z.object({
  kolom: z.literal('nilai'),
  kunci: z.enum(['akademik', 'ekonomi', 'tatib', 'saran']),
  isi: z.object({ pilihan: z.string().max(30), alasan: teks, rupiah: z.number().int().min(0).max(100_000_000).nullish() }).nullable(),
}).refine(d => !d.isi || PENILAIAN.find(p => p.kunci === d.kunci)!.opsi.some(o => o.nilai === d.isi!.pilihan), { path: ['isi'], message: 'Pilihan tidak dikenal' });
export const catatSchema = z.union([catatanSchema, nilaiSchema]);

export const tutupSchema = z.object({ selesai: z.boolean() });

// Jorokan di awal baris dipertahankan: itu susunan ayat dan hurufnya.
const baris = z.array(z.string().transform(v => v.trimEnd()).refine(v => v.length <= 1000, 'Satu aturan maksimal 1.000 huruf')).max(200, 'Maksimal 200 baris').transform(a => a.filter(Boolean));
export const tatibSchema = z.object({
  kelompok: z.enum(['IKHWAN', 'AKHWAT']),
  judul: z.string().trim().min(3, 'Tulis judulnya').max(150, 'Maksimal 150 huruf'),
  butir: z.array(z.object({
    id: z.string().regex(/^[\w-]{1,60}$/),
    judul: z.string().trim().min(2, 'Tulis judul aturannya').max(100, 'Maksimal 100 huruf'),
    pasal: optionalText.transform(v => v ?? ''),
    inti: baris.refine(a => a.length > 0, 'Tulis minimal satu aturan'),
    lengkap: baris,
    pokok: z.boolean().optional(),
  })).min(1, 'Tambah minimal satu aturan').max(40, 'Maksimal 40 kelompok aturan')
    .refine(b => new Set(b.map(x => x.id)).size === b.length, 'Ada aturan yang kembar'),
});
