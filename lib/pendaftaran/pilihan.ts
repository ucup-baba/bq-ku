/** Pilihan dan kalimat formulir pendaftaran, dipakai bersama oleh formulir online dan formulir kertas. */
export const KELAMIN = [{ nilai: 'IKHWAN', label: 'Laki-laki' }, { nilai: 'AKHWAT', label: 'Perempuan' }];
export const KEADAAN = [
  { nilai: 'REGULER', label: 'Orang tua lengkap' }, { nilai: 'YATIM', label: 'Yatim', ket: 'Ayah sudah wafat' },
  { nilai: 'PIATU', label: 'Piatu', ket: 'Ibu sudah wafat' }, { nilai: 'YATIM_PIATU', label: 'Yatim piatu', ket: 'Keduanya sudah wafat' },
  { nilai: 'DHUAFA', label: 'Dhuafa', ket: 'Orang tua lengkap, keluarga kurang mampu' },
];
export const JENJANG = [{ nilai: 'SMP', label: 'SMP' }, { nilai: 'SMA', label: 'SMA' }, { nilai: 'SMK', label: 'SMK' }];
export const kelasUntuk = (jenjang: string) => (jenjang === 'SMP' ? ['7', '8', '9'] : ['10', '11', '12']).map(k => ({ nilai: k, label: `Kelas ${k}` }));

export const TANYA_IZIN = 'Kalau nanti diterima, bolehkah tampil di website?';
export const KET_IZIN = 'Misalnya di berita kegiatan atau prestasi. Boleh dikosongkan, tidak memengaruhi penerimaan, dan bisa dicabut kapan saja lewat panitia.';
export const IZIN = [['izinNama', 'Nama anak saya boleh ditampilkan.'], ['izinFoto', 'Foto anak saya boleh ditampilkan.']] as const;
export const PERNYATAAN = 'Data di atas benar, dan saya mengizinkan Baitul Qowwam menyimpannya beserta berkasnya untuk keperluan pendaftaran santri.';
