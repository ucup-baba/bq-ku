import { BIAYA_PENUH } from './biaya';
import type { Topik } from './pertanyaan';

/** Hasil wawancara: satu pilihan dan satu kalimat alasan per bagian, tanpa angka yang dijumlahkan. */
export type KunciNilai = Topik | 'saran';
type OpsiNilai = { nilai: string; label: string; ket: string; wajibAlasan?: boolean };
export type SoalNilai = { kunci: KunciNilai; judul: string; bantu?: string; opsi: OpsiNilai[] };

export const PENILAIAN: SoalNilai[] = [
  {
    kunci: 'akademik', judul: 'Akademik dan non-akademik',
    opsi: [
      { nilai: 'SIAP', label: 'Siap', ket: 'Bisa bercerita apa yang disukai dan cara belajarnya.' },
      { nilai: 'DIBANTU', label: 'Perlu dibantu', ket: 'Ada pelajaran atau bacaan Qur’an yang tertinggal.' },
      { nilai: 'DIBAHAS', label: 'Perlu dibahas', ket: 'Lama tidak sekolah, atau minatnya tidak tersedia di sekitar BQ.' },
    ],
  },
  {
    kunci: 'ekonomi', judul: 'Ekonomi', bantu: 'Hanya menentukan besar bantuan, bukan diterima atau tidaknya.',
    opsi: [
      { nilai: 'PENUH', label: 'Biaya penuh', ket: `Sanggup ${BIAYA_PENUH}.` },
      { nilai: 'SUBSIDI_SEBAGIAN', label: 'Subsidi sebagian', ket: 'Isi perkiraan yang sanggup dibayar keluarga.' },
      { nilai: 'SUBSIDI_PENUH', label: 'Subsidi penuh', ket: 'Keluarga belum sanggup membayar.' },
      { nilai: 'DIBAHAS', label: 'Perlu dibahas', ket: 'Jawaban dan berkasnya belum sejalan, atau perlu kunjungan ke rumah.' },
    ],
  },
  {
    kunci: 'tatib', judul: 'Tata tertib',
    opsi: [
      { nilai: 'SIAP', label: 'Siap', ket: 'Anak dan orang tua sama-sama paham dan setuju.' },
      { nilai: 'CATATAN', label: 'Siap dengan catatan', ket: 'Ada aturan yang perlu didampingi.' },
      { nilai: 'DIBAHAS', label: 'Perlu dibahas', ket: 'Anak tidak mau mondok, atau ada aturan yang ditolak.' },
    ],
  },
  {
    kunci: 'saran', judul: 'Saran pengurus', bantu: 'Keputusan akhirnya di rapat pengurus.',
    opsi: [
      { nilai: 'DITERIMA', label: 'Diterima', ket: '' },
      { nilai: 'CATATAN', label: 'Diterima dengan catatan', ket: '' },
      { nilai: 'DIBAHAS', label: 'Dibahas bersama', ket: '', wajibAlasan: true },
      { nilai: 'BELUM', label: 'Belum disarankan', ket: '', wajibAlasan: true },
    ],
  },
];

export type IsiNilai = { pilihan: string; alasan?: string; rupiah?: number | null; nama?: string | null; pada?: string };
export type Nilai = Partial<Record<KunciNilai, IsiNilai>>;

const soal = (k: KunciNilai) => PENILAIAN.find(p => p.kunci === k)!;
export const labelNilai = (k: KunciNilai, pilihan: string | undefined): string =>
  soal(k).opsi.find(o => o.nilai === pilihan)?.label ?? 'Belum dinilai';
/** Tiga bagian selalu perlu satu kalimat alasan; saran hanya bila belum mantap. */
export const perluAlasan = (k: KunciNilai, pilihan: string): boolean =>
  k !== 'saran' || !!soal(k).opsi.find(o => o.nilai === pilihan)?.wajibAlasan;

/** Yang masih kurang sebelum wawancara bisa ditutup, dalam kalimat siap tampil. */
export function kurangNilai(n: Nilai): string[] {
  return PENILAIAN.flatMap(p => {
    const i = n[p.kunci];
    if (!i?.pilihan) return [`${p.judul} belum dinilai`];
    if (perluAlasan(p.kunci, i.pilihan) && !i.alasan?.trim()) return [`Alasan ${p.judul.toLowerCase()} belum ditulis`];
    if (p.kunci === 'ekonomi' && i.pilihan === 'SUBSIDI_SEBAGIAN' && !i.rupiah) return ['Perkiraan yang sanggup dibayar keluarga belum diisi'];
    return [];
  });
}

export type StatusCatatan = 'COCOK' | 'BERUBAH';
export type IsiCatatan = { status?: StatusCatatan; jawaban?: string; catatan?: string; nama?: string | null; pada?: string };
export type Catatan = Record<string, IsiCatatan>;

/** Pegangan pengurus dan petugas, sama untuk semua wawancara. */
export const PEGANGAN: string[] = [
  'Bersama, 10 menit: kenalan, lalu jelaskan urutannya.',
  'Petugas dan anak, 20 menit: pilih “Anak” di Akademik dan Tata tertib, termasuk tes baca Al-Qur’an. Orang tua menunggu bersama pengurus, di tempat yang tetap terlihat.',
  'Pengurus dan orang tua, 20 menit: pengurus bertanya, petugas mencatat. Pilih “Orang tua”, lalu buka Ekonomi. Anak menunggu di luar.',
  'Bersama lagi, 15 menit: bahas aturan yang masih ditanyakan. Setelah keluarga pulang, isi Hasil berdua.',
  'Ekonomi dan orang tua yang sudah wafat hanya dibicarakan dengan wali.',
  'Jangan menjanjikan hasil atau keringanan. Keduanya diputuskan di rapat pengurus.',
  'Catat kata-kata dan kejadiannya, bukan cap seperti “nakal” atau “malas”.',
  'Kalau anak bercerita pernah disakiti: dengarkan, jangan menginterogasi, jangan menjanjikan rahasia, dan sampaikan ke pengurus yang ditunjuk hari itu juga.',
];
