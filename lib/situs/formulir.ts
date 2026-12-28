import { WARNA_NOMINAL } from '@/lib/validation/situs';
import type { BagianIsi, IsiSitus, RekeningSitus } from './isi';

/** Susunan formulir isi halaman di dasbor. Aturan isiannya tetap di `lib/validation/situs.ts`. */
type Umum = { nama: string; label: string; bantuan?: string };
export type Kolom = Umum & (
  | { jenis: 'teks' | 'panjang' | 'tautan'; maks: number; contoh?: string }
  | { jenis: 'angka' | 'rupiah' | 'wa' | 'nomor' | 'warna' | 'film' }
  | { jenis: 'foto'; untuk?: 'rekening' }
  /** Daftar tulisan pendek, satu kotak tiap butir. */
  | { jenis: 'butir'; maks: number; satuan: string; min: number; banyak: number }
  /** Daftar kartu, masing-masing punya beberapa isian. */
  | { jenis: 'daftar'; kolom: Kolom[]; satuan: string; min: number; banyak: number; kosong: Record<string, unknown>; judul: string }
);
export type SusunanBagian = { judul: string; sub: string; lihat: string; kolom: Kolom[] | (Kolom & { jenis: 'daftar' }) };

export const NAMA_WARNA: Record<(typeof WARNA_NOMINAL)[number], string> = { limau: 'Limau', oranye: 'Oranye', biru: 'Biru', mint: 'Mint' };

const TITIK = 'Akhiri dengan titik, misalnya “juara.”';
export const SUSUNAN: Record<BagianIsi, SusunanBagian> = {
  pembuka: {
    judul: 'Pembuka “Bisa jadi”', sub: 'Yang pertama terlihat saat situs dibuka', lihat: '/',
    kolom: [
      { nama: 'jumlahSantri', label: 'Jumlah santri', jenis: 'angka' },
      { nama: 'tempat', label: 'Tempat', jenis: 'teks', maks: 60 },
      { nama: 'keyakinan', label: 'Kalimat pengantar', jenis: 'panjang', maks: 400 },
      { nama: 'foto', label: 'Foto suasana', jenis: 'foto', bantuan: 'Tampil paling awal di belakang nama tempat.' },
      {
        nama: 'kata', label: 'Bisa jadi…', jenis: 'daftar', satuan: 'kata', min: 1, banyak: 6, judul: 'kata', kosong: { kata: '', foto: null },
        kolom: [{ nama: 'kata', label: 'Kata', jenis: 'teks', maks: 18, bantuan: TITIK }, { nama: 'foto', label: 'Foto di belakang kata ini', jenis: 'foto' }],
      },
    ],
  },
  film: {
    judul: 'Film pembuka', sub: 'Film pendek tanpa suara dan satu kutipan', lihat: '/#film',
    kolom: [
      { nama: 'kutipan', label: 'Kutipan di atas film', jenis: 'panjang', maks: 200 },
      { nama: 'sumber', label: 'Siapa yang bilang, dan kapan', jenis: 'teks', maks: 160 },
      { nama: 'luas', label: 'Film untuk laptop (mendatar)', jenis: 'film' },
      { nama: 'hp', label: 'Film untuk HP (tegak)', jenis: 'film', bantuan: 'Kalau kosong, HP memakai film laptop.' },
    ],
  },
  sekilas: {
    judul: 'Sekilas', sub: 'Empat bulatan di atas foto', lihat: '/',
    kolom: [
      { nama: 'foto', label: 'Foto latar', jenis: 'foto' },
      {
        nama: 'lingkaran', label: 'Isi bulatan', jenis: 'daftar', satuan: 'bulatan', min: 1, banyak: 4, judul: 'judul', kosong: { judul: '', isi: '' },
        kolom: [{ nama: 'judul', label: 'Judul', jenis: 'teks', maks: 14 }, { nama: 'isi', label: 'Penjelasan', jenis: 'panjang', maks: 140 }],
      },
    ],
  },
  cerita: {
    judul: 'Cerita santri', sub: 'Kata yang bisa dibuka untuk dibaca ceritanya', lihat: '/#cerita',
    kolom: {
      nama: '', label: 'Cerita', jenis: 'daftar', satuan: 'cerita', min: 1, banyak: 8, judul: 'kata',
      kosong: { kata: '', ringkas: '', isi: '', foto: null, besar: '', kecil: '', tautan: '', teksTautan: '' },
      kolom: [
        { nama: 'kata', label: 'Kata', jenis: 'teks', maks: 18, bantuan: TITIK },
        { nama: 'ringkas', label: 'Keterangan singkat', jenis: 'teks', maks: 60 },
        { nama: 'isi', label: 'Ceritanya', jenis: 'panjang', maks: 600 },
        { nama: 'foto', label: 'Foto', jenis: 'foto', bantuan: 'Tanpa foto, yang tampil tulisan besarnya.' },
        { nama: 'besar', label: 'Tulisan besar (boleh kosong)', jenis: 'panjang', maks: 220, bantuan: 'Kutipan atau satu angka.' },
        { nama: 'kecil', label: 'Keterangan tulisan besar atau foto (boleh kosong)', jenis: 'teks', maks: 200 },
        { nama: 'tautan', label: 'Alamat lanjutan (boleh kosong)', jenis: 'tautan', maks: 300, contoh: '/kabar/…' },
        { nama: 'teksTautan', label: 'Tulisan tautannya', jenis: 'teks', maks: 60, contoh: 'Baca ceritanya' },
      ],
    },
  },
  pesan: {
    judul: 'Pesan besar', sub: 'Satu kalimat besar di tengah beranda', lihat: '/',
    kolom: [
      { nama: 'besar', label: 'Kalimat besar', jenis: 'panjang', maks: 90 },
      { nama: 'isi', label: 'Lanjutannya (boleh kosong)', jenis: 'panjang', maks: 240 },
      { nama: 'sumber', label: 'Siapa yang bilang (boleh kosong)', jenis: 'teks', maks: 200 },
    ],
  },
  motto: {
    judul: 'Motto', sub: 'Tulisan besar yang bergeser saat digulir', lihat: '/',
    kolom: [
      { nama: 'baris', label: 'Baris motto', jenis: 'butir', satuan: 'baris', maks: 40, min: 1, banyak: 4 },
      { nama: 'keterangan', label: 'Keterangan (boleh kosong)', jenis: 'teks', maks: 200 },
      { nama: 'foto', label: 'Foto latar', jenis: 'foto' },
    ],
  },
  kajian: {
    judul: 'Kajian', sub: 'Judul halaman kajian', lihat: '/kajian',
    kolom: [{ nama: 'judul', label: 'Judul', jenis: 'teks', maks: 60 }, { nama: 'isi', label: 'Pengantar (boleh kosong)', jenis: 'panjang', maks: 240 }],
  },
  profil: {
    judul: 'Tentang kami', sub: 'Profil, alamat, dan legalitas', lihat: '/tentang',
    kolom: [
      { nama: 'sebutan', label: 'Sebutan singkat', jenis: 'teks', maks: 160 },
      { nama: 'tentang', label: 'Tentang Baitul Qowwam', jenis: 'panjang', maks: 8000, bantuan: 'Baris kosong memisahkan paragraf. Awali baris dengan ## untuk judul kecil.' },
      { nama: 'foto', label: 'Foto halaman Tentang kami', jenis: 'foto' },
      { nama: 'alamat', label: 'Alamat', jenis: 'panjang', maks: 200 },
      { nama: 'legalitas', label: 'Legalitas', jenis: 'butir', satuan: 'baris', maks: 160, min: 0, banyak: 8 },
      { nama: 'catatanFoto', label: 'Catatan foto di kaki halaman (boleh kosong)', jenis: 'teks', maks: 200 },
    ],
  },
  kontak: {
    judul: 'Kontak dan media sosial', sub: 'WhatsApp, peta, dan akun resmi', lihat: '/tentang',
    kolom: [
      { nama: 'wa', label: 'Nomor WhatsApp', jenis: 'wa', bantuan: 'Dipakai semua tombol WhatsApp di situs, termasuk donasi.' },
      { nama: 'peta', label: 'Tautan Google Maps', jenis: 'tautan', maks: 300, contoh: 'https://maps.app.goo.gl/…' },
      { nama: 'youtube', label: 'YouTube', jenis: 'tautan', maks: 300, contoh: 'https://' },
      { nama: 'instagram', label: 'Instagram', jenis: 'tautan', maks: 300, contoh: 'https://' },
      { nama: 'facebook', label: 'Facebook', jenis: 'tautan', maks: 300, contoh: 'https://' },
      { nama: 'tiktok', label: 'TikTok', jenis: 'tautan', maks: 300, contoh: 'https://' },
    ],
  },
  donasi: {
    judul: 'Halaman donasi', sub: 'Pilihan nominal, foto, dan barang yang dicari', lihat: '/donasi',
    kolom: [
      {
        nama: 'pilihan', label: 'Pilihan nominal', jenis: 'daftar', satuan: 'pilihan', min: 1, banyak: 4, judul: 'kata', kosong: { nominal: null, kata: '', foto: null, warna: 'limau' },
        kolom: [
          { nama: 'nominal', label: 'Nominal', jenis: 'rupiah' },
          { nama: 'kata', label: 'Bisa jadi…', jenis: 'teks', maks: 18, bantuan: 'Akhiri dengan titik, misalnya “beras.”' },
          { nama: 'warna', label: 'Warna bulatan', jenis: 'warna' },
          { nama: 'foto', label: 'Foto', jenis: 'foto' },
        ],
      },
      { nama: 'fotoBebas', label: 'Foto sebelum memilih nominal', jenis: 'foto' },
      { nama: 'guna', label: 'Dipakai untuk apa (boleh kosong)', jenis: 'panjang', maks: 200 },
      { nama: 'barang', label: 'Barang yang lagi dicari', jenis: 'butir', satuan: 'barang', maks: 40, min: 0, banyak: 12 },
      { nama: 'fotoBarang', label: 'Foto halaman barang', jenis: 'foto' },
    ],
  },
};

export const SUSUNAN_REKENING: SusunanBagian = {
  judul: 'Rekening dan QRIS', sub: 'Tampil di halaman donasi', lihat: '/donasi#kirim',
  kolom: [
    {
      nama: 'rekening', label: 'Rekening', jenis: 'daftar', satuan: 'rekening', min: 0, banyak: 4, judul: 'bank', kosong: { bank: '', nomor: '', nama: '' },
      kolom: [{ nama: 'bank', label: 'Bank', jenis: 'teks', maks: 40 }, { nama: 'nomor', label: 'Nomor rekening', jenis: 'nomor' }, { nama: 'nama', label: 'Atas nama', jenis: 'teks', maks: 100 }],
    },
    { nama: 'qris', label: 'Gambar QRIS', jenis: 'foto', untuk: 'rekening', bantuan: 'Potong sampai kotak kodenya saja, supaya mudah dipindai.' },
  ],
};

export const KELOMPOK_ISI: { judul: string; bagian: BagianIsi[] }[] = [
  { judul: 'Beranda', bagian: ['pembuka', 'film', 'sekilas', 'cerita', 'pesan', 'motto'] },
  { judul: 'Halaman lain', bagian: ['donasi', 'profil', 'kontak', 'kajian'] },
];

/** Hal yang masih kosong dan terasa oleh pengunjung, ditulis per bagian. */
export function yangKurang(isi: IsiSitus, r: RekeningSitus): Partial<Record<BagianIsi | 'rekening', string>> {
  const tanpaFoto = (n: number, apa: string) => (n > 0 ? `${n} ${apa} belum punya foto` : undefined);
  return {
    pembuka: tanpaFoto(isi.pembuka.kata.filter(k => !k.foto).length, 'kata'),
    film: isi.film.luas || isi.film.hp ? undefined : 'Filmnya belum ada',
    sekilas: isi.sekilas.foto ? undefined : 'Fotonya belum ada',
    motto: isi.motto.foto ? undefined : 'Fotonya belum ada',
    donasi: tanpaFoto(isi.donasi.pilihan.filter(p => !p.foto).length, 'nominal'),
    profil: isi.profil.tentang ? undefined : 'Tulisan tentang BQ belum diisi',
    kontak: isi.kontak.wa ? undefined : 'Nomor WhatsApp belum diisi',
    rekening: r.rekening.length || r.qris ? undefined : 'Belum ada rekening, jadi donatur belum bisa transfer',
  };
}
