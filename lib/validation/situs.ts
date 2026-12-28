import { z } from 'zod';

const teks = (maks: number) => z.string().trim().min(1, 'Wajib diisi').max(maks, `Maksimal ${maks} huruf`);
const bolehKosong = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} huruf`);
const pecahan = z.number().min(0).max(1);
const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/**
 * Foto di bucket `situs`. `x`/`y` (persen) = bagian yang harus tetap terlihat saat foto dipotong mengikuti layar.
 * Gambar QRIS memakai folder `rekening/`, yang hanya bisa ditulis Superadmin.
 */
export const fotoSchema = z.object({
  path: z.string().regex(new RegExp(`^(gambar|rekening)/${ID}$`), 'Gambar tidak dikenal'),
  alt: bolehKosong(200),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  rasio: z.number().positive().max(20),
});
const foto = fotoSchema.nullable();

const tautan = bolehKosong(300).refine(v => v === '' || /^(\/(?!\/)|https:\/\/)\S*$/.test(v), 'Isi alamat yang diawali https:// atau /');
const tautanLuar = bolehKosong(300).refine(v => v === '' || /^https:\/\/\S+$/.test(v), 'Isi alamat yang diawali https://');

/** Benda bulat berwarna terang di bingkai pertama film: titik huruf "j" berubah menjadi benda ini. */
const bingkai = z.object({
  foto: fotoSchema,
  video: z.string().regex(new RegExp(`^film/${ID}\\.mp4$`), 'Film tidak dikenal').nullable(),
  x: pecahan,
  y: pecahan,
  r: z.number().min(0.01).max(0.45),
});

export const WARNA_NOMINAL = ['limau', 'oranye', 'biru', 'mint'] as const;

/** Isi halaman situs. Tiap kunci satu bagian yang disimpan sendiri-sendiri dari dasbor. */
export const isiSitusSchema = z.object({
  pembuka: z.object({
    tempat: teks(60),
    foto,
    jumlahSantri: z.number().int().min(1).max(5000),
    keyakinan: teks(400),
    kata: z.array(z.object({ kata: teks(18), foto })).min(1, 'Isi minimal satu kata').max(6),
  }),
  film: z.object({ kutipan: teks(200), sumber: bolehKosong(160), luas: bingkai.nullable(), hp: bingkai.nullable() }),
  pesan: z.object({ besar: teks(90), isi: bolehKosong(240), sumber: bolehKosong(200) }),
  sekilas: z.object({
    foto,
    lingkaran: z.array(z.object({ judul: teks(14), isi: teks(140) })).min(1).max(4),
  }),
  cerita: z.array(z.object({
    kata: teks(18), ringkas: teks(60), isi: teks(600), foto,
    /** Tulisan besar pengganti foto: kutipan atau satu angka. */
    besar: bolehKosong(220), kecil: bolehKosong(200),
    tautan, teksTautan: bolehKosong(60),
  })).min(1).max(8),
  motto: z.object({ baris: z.array(teks(40)).min(1).max(4), keterangan: bolehKosong(200), foto }),
  kajian: z.object({ judul: teks(60), isi: bolehKosong(240) }),
  profil: z.object({
    sebutan: teks(160), alamat: teks(200), legalitas: z.array(teks(160)).max(8), tentang: bolehKosong(8000), foto, catatanFoto: bolehKosong(200),
  }),
  kontak: z.object({
    wa: z.string().regex(/^(62\d{8,13})?$/, 'Nomor WhatsApp belum pas'),
    peta: tautanLuar, youtube: tautanLuar, instagram: tautanLuar, facebook: tautanLuar, tiktok: tautanLuar,
  }),
  donasi: z.object({
    pilihan: z.array(z.object({
      nominal: z.number().int().min(1000, 'Minimal Rp1.000').max(999_000, 'Maksimal Rp999.000 supaya muat di bulatannya').multipleOf(1000, 'Kelipatan Rp1.000'),
      kata: teks(18), foto, warna: z.enum(WARNA_NOMINAL),
    })).min(1).max(4),
    fotoBebas: foto,
    fotoBarang: foto,
    guna: bolehKosong(200),
    barang: z.array(teks(40)).max(12),
  }),
});

/** Rekening dan QRIS disimpan terpisah karena hanya Superadmin yang boleh mengubahnya. */
export const rekeningSitusSchema = z.object({
  rekening: z.array(z.object({
    bank: teks(40),
    nomor: z.string().trim().transform(v => v.replace(/[\s.-]/g, '')).pipe(z.string().regex(/^\d{6,20}$/, 'Nomor rekening 6 sampai 20 angka')),
    nama: teks(100),
  })).max(4),
  qris: foto,
});
