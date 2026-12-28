import type { z } from 'zod';
import type { fotoSchema, isiSitusSchema, rekeningSitusSchema } from '@/lib/validation/situs';
import { isiSitusSchema as skemaIsi, rekeningSitusSchema as skemaRekening } from '@/lib/validation/situs';

export type Foto = z.infer<typeof fotoSchema>;
export type IsiSitus = z.infer<typeof isiSitusSchema>;
export type BagianIsi = keyof IsiSitus;
export type RekeningSitus = z.infer<typeof rekeningSitusSchema>;
export type Bingkai = NonNullable<IsiSitus['film']['luas']>;
export type CeritaKata = IsiSitus['cerita'][number];
export type PilihanDonasi = IsiSitus['donasi']['pilihan'][number];

export const BAGIAN_ISI = Object.keys(skemaIsi.shape) as BagianIsi[];

/**
 * Isi bawaan sebelum bagian itu disimpan dari dasbor. Tanpa foto, nama santri, nomor WhatsApp, dan rekening:
 * semuanya diisi dari dasbor supaya tidak tertulis di repo.
 */
export const ISI_BAWAAN: IsiSitus = {
  pembuka: {
    tempat: 'Plumbon, Tempel, Sleman',
    foto: null,
    jumlahSantri: 55,
    keyakinan: 'Baitul Qowwam berkeyakinan, bahwa setiap anak memiliki potensinya masing-masing. Potensi itu dapat digali dan ditekuni sehingga menjadi suatu kelebihan.',
    kata: ['berani.', 'peternak.', 'pendekar.', 'guru.', 'juara.'].map(kata => ({ kata, foto: null })),
  },
  film: {
    kutipan: 'Awalnya deg-degan, tapi setelah naik perahu jadi seru sekali.',
    sumber: 'Santri Baitul Qowwam, arung jeram di Sungai Elo, September 2025',
    luas: null, hp: null,
  },
  pesan: {
    besar: 'Jangan minder dengan keadaan.',
    isi: 'Yang terpenting adalah memiliki keyakinan, ilmu, dan akhlak yang baik.',
    sumber: 'H. Agus Triyanta, penasihat yayasan, saat menyambut santri baru, 18 Juli 2026',
  },
  sekilas: {
    foto: null,
    lingkaran: [
      { judul: '55', isi: 'santri tinggal di sini. 15 di antaranya baru datang Juli 2026.' },
      { judul: 'Sekolah', isi: 'SMP-nya dipilihkan BQ. SMA atau SMK menyesuaikan minat, jarak, dan jurusan yang ada.' },
      { judul: 'Mondok', isi: 'hafalan Al-Qur’an, shalat malam, sampai pidato bahasa Arab, Inggris, dan Jawa.' },
      { judul: 'Ekskul', isi: 'dari Tapak Suci sampai komputer.' },
    ],
  },
  cerita: [
    {
      kata: 'juara.', ringkas: 'Olimpiade matematika', foto: null,
      besar: '“Yang penting jangan cepat puas, karena belajar itu tidak ada akhirnya.”', kecil: 'Santri SMP',
      isi: 'Kata seorang santri SMP yang berprestasi di Olimpiade Matematika tingkat Kabupaten Sleman. Tanpa les tambahan.', tautan: '', teksTautan: '',
    },
    {
      kata: 'guru.', ringkas: 'Alumni pulang untuk mengajar', foto: null,
      besar: '“Saya ingin mengajari anak-anak lain supaya tidak takut belajar.”', kecil: 'Santri SMP',
      isi: 'Itu cita-cita salah satu santri. Makin banyak alumni yang sudah melakukannya, di sini.', tautan: '', teksTautan: '',
    },
    {
      kata: 'peternak.', ringkas: 'Lele, domba, dan rumput pakan', foto: null, besar: 'Dari kolam sampai dapur.', kecil: 'Budidaya lele di kompleks asrama',
      isi: 'Santri memijahkan lele di kompleks asrama. Sebagian dijual, sebagian masuk dapur.', tautan: '', teksTautan: '',
    },
    {
      kata: 'pendekar.', ringkas: 'Latihan bela diri', foto: null, besar: 'Tapak Suci.', kecil: 'Di aula asrama putra',
      isi: 'Aula asrama putra rutin berubah jadi tempat latihan bela diri.', tautan: '', teksTautan: '',
    },
    {
      kata: 'sarjana.', ringkas: '27 lulusan kuliah dengan beasiswa', foto: null, besar: '27',
      kecil: 'Farmasi, penginderaan jauh, mekatronika, otomotif, manajemen, ekonomi syariah, sejarah, pendidikan',
      isi: 'Sampai Oktober 2021, 27 lulusan melanjutkan ke perguruan tinggi dengan beasiswa.', tautan: '', teksTautan: '',
    },
  ],
  motto: { baris: ['Luhur budinya', 'Dalam ilmunya', 'Tangguh juangnya'], keterangan: 'Motto ini tercetak di punggung kaus santri.', foto: null },
  kajian: { judul: 'Kajian Ihya', isi: 'Bersama H. Agus Triyanta. Hampir tiap pekan ada bagian baru.' },
  profil: {
    sebutan: 'Rumah pemberdayaan untuk santri SMP, SMA, dan SMK.',
    alamat: 'Plumbon Kidul RT 002 RW 013, Mororejo, Tempel, Sleman 55552',
    legalitas: ['Akta Notaris No. 02, 18 Januari 2010', 'SK Kemenkumham AHU-0004478.AH.01.12 Tahun 2021'],
    tentang: '', foto: null,
    catatanFoto: 'Foto dan video dari dokumentasi Baitul Qowwam.',
  },
  kontak: { wa: '', peta: 'https://www.google.com/maps/search/?api=1&query=Panti+Asuhan+Baitul+Qowwam+Tempel+Sleman', youtube: '', instagram: '', facebook: '', tiktok: '' },
  donasi: {
    pilihan: [
      { nominal: 50_000, kata: 'makan siang.', foto: null, warna: 'limau' },
      { nominal: 100_000, kata: 'beras.', foto: null, warna: 'oranye' },
      { nominal: 250_000, kata: 'genteng.', foto: null, warna: 'biru' },
      { nominal: 500_000, kata: 'sepeda.', foto: null, warna: 'mint' },
    ],
    fotoBebas: null, fotoBarang: null,
    guna: 'Dipakai untuk makan, sekolah, kesehatan, kebutuhan harian, guru, dan perawatan asrama.',
    barang: [],
  },
};

export const REKENING_KOSONG: RekeningSitus = { rekening: [], qris: null };

const objek = (v: unknown): Record<string, unknown> | null =>
  (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null);

/** Isi tersimpan digabung dengan bawaan per bagian. Bagian yang rusak kembali ke bawaan, bagian lain tetap dipakai. */
export function bacaIsi(nilai: unknown): IsiSitus {
  const n = objek(nilai) ?? {};
  const hasil: Record<string, unknown> = { ...ISI_BAWAAN };
  for (const k of BAGIAN_ISI) {
    if (!(k in n)) continue;
    // Kolom yang baru ditambahkan belum ada di isi lama, jadi diisi dari bawaannya.
    const lama = objek(n[k]);
    const p = skemaIsi.shape[k].safeParse(lama ? { ...ISI_BAWAAN[k], ...lama } : n[k]);
    if (p.success) hasil[k] = p.data;
    else console.error(`Isi situs bagian "${k}" tidak terbaca, memakai bawaan:`, p.error.issues[0]?.path.join('.'), p.error.issues[0]?.message);
  }
  return hasil as IsiSitus;
}

/** Rekening tidak pernah punya bawaan: lebih baik kosong daripada menampilkan nomor yang keliru. */
export function bacaRekening(nilai: unknown): RekeningSitus {
  const p = skemaRekening.safeParse({ ...REKENING_KOSONG, ...objek(nilai) });
  if (p.success) return p.data;
  console.error('Rekening situs tidak terbaca:', p.error.issues[0]?.path.join('.'), p.error.issues[0]?.message);
  return REKENING_KOSONG;
}
