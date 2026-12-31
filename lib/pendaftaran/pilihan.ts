/** Pilihan dan kalimat formulir pendaftaran, dipakai bersama oleh formulir online dan formulir kertas. */
export const KELAMIN = [{ nilai: 'IKHWAN', label: 'Laki-laki' }, { nilai: 'AKHWAT', label: 'Perempuan' }];
export const KEADAAN = [
  { nilai: 'REGULER', label: 'Orang tua lengkap' }, { nilai: 'YATIM', label: 'Yatim', ket: 'Ayah sudah wafat' },
  { nilai: 'PIATU', label: 'Piatu', ket: 'Ibu sudah wafat' }, { nilai: 'YATIM_PIATU', label: 'Yatim piatu', ket: 'Keduanya sudah wafat' },
  { nilai: 'DHUAFA', label: 'Dhuafa', ket: 'Orang tua lengkap, keluarga kurang mampu' },
];
/** Hanya menerima siswa baru, jadi kelasnya mengikuti jenjang dan tidak ditanyakan. */
export const kelasMasuk = (jenjang: string) => (jenjang === 'SMP' ? '7' : '10');
export const JENJANG = ['SMP', 'SMA', 'SMK'].map(j => ({ nilai: j, label: j, ket: `Kelas ${kelasMasuk(j)}` }));
export const KET_JENJANG = 'Untuk sementara belum menerima pindahan ke kelas 8, 9, 11, atau 12.';

export const TANYA_IZIN = 'Kalau nanti diterima, bolehkah namanya tampil di website?';
export const KET_IZIN = 'Misalnya di berita kegiatan atau prestasi. Boleh dikosongkan, tidak memengaruhi penerimaan, dan bisa dicabut kapan saja lewat panitia.';
export const IZIN = 'Nama anak saya boleh ditampilkan.';
export const PERNYATAAN = 'Data di atas benar, dan saya mengizinkan Baitul Qowwam menyimpannya beserta berkasnya untuk keperluan pendaftaran santri.';
