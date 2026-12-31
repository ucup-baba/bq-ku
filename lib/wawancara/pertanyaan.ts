import { BIAYA_PENUH } from './biaya';

/**
 * Pertanyaan wawancara calon santri: satu sumber untuk formulir keluarga, layar petugas, dan pemeriksaan server.
 * `gali` dan `contoh` adalah pedoman petugas dan tidak pernah tampil ke keluarga.
 * Bila arti sebuah kunci jawaban berubah, buat kunci baru dan naikkan VERSI_FORMULIR; jawaban lama memakai kunci lamanya.
 */
export const VERSI_FORMULIR = 1;

export type Bagian = 'ortu' | 'anak';
export type Topik = 'akademik' | 'ekonomi' | 'tatib';
export type NilaiJawaban = string | string[] | number;
export type Jawaban = Record<string, NilaiJawaban>;
export type Konteks = {
  jenjang: string; kelas: string; statusSosial: string | null; pekerjaanOrtu: string | null; riwayatTahfidz: string | null;
};

type Opsi = { nilai: string; label: string; ket?: string };
export type Kolom = {
  kunci: string; label: string; jenis: 'teks' | 'panjang' | 'pilih' | 'banyak' | 'angka' | 'rupiah';
  opsi?: Opsi[]; opsional?: boolean; petunjuk?: string; bila?: (j: Jawaban) => boolean;
};
export type Pertanyaan = {
  id: string; topik: Topik; oleh: Bagian; tanya: string; petunjuk?: string; kolom: Kolom[];
  /** Hanya untuk sebagian calon, menurut data pendaftaran atau jawaban lain. */
  syarat?: (k: Konteks, j: Jawaban) => boolean;
  tambahan?: boolean;
  /** Tidak ada di formulir; ditanyakan petugas tanpa orang tua. */
  langsung?: boolean;
  /** Hasil yang tinggal dipilih petugas, untuk hal yang dites di tempat. */
  hasil?: string[];
  gali: string; contoh: string;
  /** Yang sudah ditulis saat mendaftar; ditampilkan, tidak ditanyakan ulang. */
  dariDaftar?: (k: Konteks) => string | null;
};

const opsi = (...o: ([string, string] | [string, string, string])[]): Opsi[] => o.map(([nilai, label, ket]) => ({ nilai, label, ...(ket ? { ket } : {}) }));
const adalah = (kunci: string, ...nilai: string[]) => (j: Jawaban) => nilai.includes(String(j[kunci] ?? ''));
const memuat = (kunci: string, nilai: string) => (j: Jawaban) => Array.isArray(j[kunci]) && (j[kunci] as string[]).includes(nilai);

const keSmaSmk = (k: Konteks) => k.jenjang !== 'SMP';
/** Jalur subsidi, yatim, piatu, dhuafa, dan siapa pun yang belum sanggup membayar penuh. */
export const perluTambahan = (k: Konteks, j: Jawaban): boolean =>
  (!!k.statusSosial && k.statusSosial !== 'REGULER') || adalah('biaya', 'SEBAGIAN', 'BELUM')(j);

export const PERTANYAAN: Pertanyaan[] = [
  // ------------------------------------------------------------------ Akademik dan non-akademik
  {
    id: 'pelajaran', topik: 'akademik', oleh: 'anak', tanya: 'Pelajaran apa yang paling kamu suka, dan apa yang paling berat?',
    kolom: [
      { kunci: 'pelajaranSuka', label: 'Yang paling kamu suka', jenis: 'teks' },
      { kunci: 'pelajaranBerat', label: 'Yang paling berat', jenis: 'teks' },
    ],
    gali: 'Cari cara belajarnya, bukan cuma nama pelajarannya.', contoh: 'Kalau nggak paham di kelas, biasanya kamu ngapain?',
  },
  {
    id: 'riwayatSekolah', topik: 'akademik', oleh: 'ortu', tanya: 'Pernah tinggal kelas, pindah sekolah, atau lama tidak masuk?',
    kolom: [
      { kunci: 'riwayatSekolah', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['TIDAK', 'Tidak pernah'], ['PERNAH', 'Pernah']) },
      { kunci: 'riwayatSekolahCerita', label: 'Ceritakan singkat', jenis: 'panjang', petunjuk: 'Kapan dan karena apa', bila: adalah('riwayatSekolah', 'PERNAH') },
    ],
    gali: 'Tanyakan sebabnya dengan tenang: sakit, biaya, pindah rumah, atau masalah di sekolah. Lihat juga naik turunnya rapor, tanpa membandingkan dengan anak lain.',
    contoh: 'Boleh diceritakan, waktu itu pindahnya karena apa?',
  },
  {
    id: 'lanjutSekolah', topik: 'akademik', oleh: 'anak', syarat: keSmaSmk, tanya: 'Mau lanjut ke mana, dan kenapa?',
    petunjuk: 'Sekolahnya nanti disesuaikan juga dengan jarak dan jurusan yang tersedia di sekitar BQ.',
    kolom: [
      { kunci: 'sekolahMinat', label: 'Jenis sekolah dan jurusan', jenis: 'teks', petunjuk: 'Contoh: SMK jurusan teknik komputer' },
      { kunci: 'sekolahAlasan', label: 'Alasannya', jenis: 'panjang' },
      { kunci: 'sekolahKedua', label: 'Pilihan kedua', jenis: 'teks' },
    ],
    gali: 'Jelaskan batasnya: jarak dan jurusan yang ada. Jangan menjanjikan sekolah tertentu.',
    contoh: 'Kalau jurusan itu nggak ada di dekat sini, pilihan keduamu apa?',
  },
  {
    id: 'ngaji', topik: 'akademik', oleh: 'anak', tanya: 'Sudah sampai mana baca Qur’an dan hafalanmu?', petunjuk: 'Belum bisa juga tidak apa-apa.',
    kolom: [
      { kunci: 'bacaQuran', label: 'Baca Qur’an', jenis: 'pilih', opsi: opsi(['BELUM', 'Belum bisa'], ['IQRA', 'Masih Iqra'], ['LANCAR', 'Lancar'], ['TAJWID', 'Lancar dengan tajwid']) },
      { kunci: 'hafalan', label: 'Hafalan', jenis: 'teks', opsional: true, petunjuk: 'Contoh: juz 30 sampai surah An-Naba' },
    ],
    dariDaftar: k => (k.riwayatTahfidz ? `Hafalan saat mendaftar: ${k.riwayatTahfidz}` : null),
    gali: 'Tanyakan sehari-hari ngaji dengan siapa dan seberapa sering.', contoh: 'Di rumah biasanya ngaji jam berapa, sama siapa?',
  },
  {
    id: 'tesQuran', topik: 'akademik', oleh: 'anak', langsung: true, tanya: 'Tes baca Al-Qur’an: QS. Maryam ayat 1–5', kolom: [],
    hasil: ['Lancar dan tajwidnya baik', 'Lancar, tajwidnya perlu dibenahi', 'Terbata-bata', 'Belum bisa'],
    gali: 'Buka mushaf dan minta anak membaca sendiri. Ayat 1 berisi huruf tanpa harakat yang dibaca nama hurufnya: Kaf, Ha, Ya, ‘Ain, Shad. Yang jarang membaca biasanya ragu di sini. Di ayat 2–5, dengarkan kelancaran, panjang pendek, dan dengungnya. Kalau anak masih Iqra, cukup minta membaca Iqra-nya. Dipakai untuk menentukan kelompok halaqoh.',
    contoh: 'Santai aja, dibaca pelan-pelan juga boleh.',
  },
  {
    id: 'kegiatan', topik: 'akademik', oleh: 'anak', tanya: 'Kegiatan apa yang pernah kamu ikuti, dan apa yang mau dicoba di sini?',
    kolom: [
      { kunci: 'kegiatanPernah', label: 'Yang pernah kamu ikuti', jenis: 'teks', opsional: true, petunjuk: 'Contoh: pramuka, silat, futsal' },
      { kunci: 'kegiatanMinat', label: 'Yang mau kamu coba di sini', jenis: 'banyak', opsional: true, opsi: opsi(['TAPAK_SUCI', 'Tapak Suci'], ['KOMPUTER', 'Komputer'], ['OLAHRAGA', 'Olahraga'], ['LAIN', 'Yang lain']) },
      { kunci: 'kegiatanLain', label: 'Apa itu?', jenis: 'teks', bila: memuat('kegiatanMinat', 'LAIN') },
    ],
    gali: 'Bedakan yang memang disukai dengan yang sekadar ikut teman.', contoh: 'Dari semua itu, mana yang kalau libur pun tetap kamu lakukan?',
  },
  {
    id: 'bangga', topik: 'akademik', oleh: 'anak', tanya: 'Hal apa yang paling kamu banggakan?', petunjuk: 'Tidak harus juara lomba.',
    kolom: [{ kunci: 'bangga', label: 'Ceritakan', jenis: 'panjang' }],
    gali: 'Cari usaha di baliknya. Cocokkan dengan sertifikat kalau ada.', contoh: 'Bagian paling susahnya waktu itu apa?',
  },
  // ------------------------------------------------------------------ Ekonomi
  {
    id: 'penghasilan', topik: 'ekonomi', oleh: 'ortu', tanya: 'Bagaimana penghasilan keluarga didapat?',
    kolom: [{ kunci: 'penghasilan', label: 'Pilih yang paling sesuai', jenis: 'pilih', opsi: opsi(['TETAP', 'Tetap setiap bulan'], ['HARIAN', 'Harian'], ['MUSIMAN', 'Musiman'], ['TIDAK_ADA', 'Sedang tidak ada']) }],
    dariDaftar: k => (k.pekerjaanOrtu ? `Pekerjaan saat mendaftar: ${k.pekerjaanOrtu}` : null),
    gali: 'Pahami bulan ramai dan bulan sepinya.', contoh: 'Dalam setahun, bulan apa yang paling berat?',
  },
  {
    id: 'kisaran', topik: 'ekonomi', oleh: 'ortu', tanya: 'Berapa kisaran penghasilan keluarga sebulan?',
    kolom: [{
      kunci: 'kisaran', label: 'Kisaran per bulan', jenis: 'pilih',
      opsi: opsi(['BAWAH_1', 'Di bawah Rp1 juta'], ['1_2', 'Rp1–2 juta'], ['2_3_5', 'Rp2–3,5 juta'], ['3_5_5', 'Rp3,5–5 juta'], ['ATAS_5', 'Di atas Rp5 juta'], ['BERTEMU', 'Dibicarakan saat bertemu']),
    }],
    gali: 'Cukup kisarannya. Jangan menekan minta angka pasti.', contoh: 'Itu sudah termasuk penghasilan Ibu, atau Bapak saja?',
  },
  {
    id: 'tanggungan', topik: 'ekonomi', oleh: 'ortu', tanya: 'Berapa orang yang ditanggung, dan berapa yang masih sekolah?',
    kolom: [
      { kunci: 'tanggungan', label: 'Orang yang ditanggung', jenis: 'angka', petunjuk: 'Termasuk calon santri' },
      { kunci: 'tanggunganSekolah', label: 'Yang masih sekolah', jenis: 'angka' },
    ],
    gali: 'Cocokkan dengan kartu keluarga. Tanyakan yang ditanggung di luar KK.', contoh: 'Selain yang di KK, ada kakek atau nenek yang ikut ditanggung?',
  },
  {
    id: 'penanggung', topik: 'ekonomi', oleh: 'ortu', tanya: 'Siapa yang akan menanggung biaya di BQ?',
    kolom: [
      { kunci: 'penanggung', label: 'Boleh lebih dari satu', jenis: 'banyak', opsi: opsi(['AYAH', 'Ayah'], ['IBU', 'Ibu'], ['WALI', 'Wali'], ['KELUARGA', 'Keluarga lain'], ['DONATUR', 'Donatur']) },
    ],
    gali: 'Pastikan orangnya tahu dan bersedia. Catat nomornya.', contoh: 'Pakdenya sudah tahu dan setuju, Bu?',
  },
  {
    id: 'biaya', topik: 'ekonomi', oleh: 'ortu', tanya: 'Berapa biaya bulanan yang sanggup dibayar?',
    petunjuk: `Biaya penuh: ${BIAYA_PENUH}. Jawaban ini hanya untuk menentukan besar bantuan, bukan diterima atau tidaknya.`,
    kolom: [
      { kunci: 'biaya', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['PENUH', 'Biaya penuh'], ['SEBAGIAN', 'Sebagian'], ['BELUM', 'Belum sanggup']) },
      { kunci: 'biayaSanggup', label: 'Yang sanggup dibayar per bulan', jenis: 'rupiah', bila: adalah('biaya', 'SEBAGIAN') },
    ],
    gali: `Biaya penuh: ${BIAYA_PENUH}. Lebih baik angka kecil yang lancar daripada besar tetapi macet. Jangan menjanjikan keringanan, itu diputuskan pengurus di rapat.`, contoh: 'Kalau bulan itu sepi, angka segini masih aman?',
  },
  {
    id: 'bantuan', topik: 'ekonomi', oleh: 'ortu', tanya: 'Bantuan apa yang sudah diterima?',
    kolom: [
      { kunci: 'bantuan', label: 'Pilih semua yang ada', jenis: 'banyak', opsi: opsi(['KIP_PIP', 'KIP atau PIP'], ['PKH', 'PKH'], ['KKS', 'KKS'], ['SKTM', 'SKTM'], ['LAIN', 'Beasiswa atau bantuan lain'], ['TIDAK_ADA', 'Tidak ada']) },
      { kunci: 'bantuanLain', label: 'Bantuan apa?', jenis: 'teks', bila: memuat('bantuan', 'LAIN') },
    ],
    gali: 'Cocokkan dengan berkas. Kalau berhak tetapi belum punya, catat untuk dibantu mengurus.', contoh: 'Kartunya sudah pernah dicairkan belum, Bu?',
  },
  {
    id: 'pengasuh', topik: 'ekonomi', oleh: 'ortu', syarat: perluTambahan, tambahan: true, tanya: 'Siapa yang mengasuh calon santri sehari-hari?',
    kolom: [{ kunci: 'pengasuh', label: 'Hubungannya, dan sejak kapan', jenis: 'teks', petunjuk: 'Contoh: nenek, sejak 2022' }],
    gali: 'Pastikan siapa yang berhak mengambil keputusan dan siapa yang dihubungi saat darurat.', contoh: 'Kalau ada apa-apa malam hari, siapa yang paling cepat kami telepon?',
  },
  {
    id: 'pengeluaran', topik: 'ekonomi', oleh: 'ortu', syarat: perluTambahan, tambahan: true, tanya: 'Pengeluaran rutin apa yang paling besar?',
    kolom: [
      { kunci: 'pengeluaran', label: 'Boleh lebih dari satu', jenis: 'banyak', opsi: opsi(['KONTRAKAN', 'Kontrakan'], ['CICILAN', 'Cicilan'], ['PENGOBATAN', 'Pengobatan'], ['SEKOLAH', 'Sekolah'], ['LAIN', 'Lainnya']) },
      { kunci: 'pengeluaranLain', label: 'Untuk apa?', jenis: 'teks', bila: memuat('pengeluaran', 'LAIN') },
    ],
    gali: 'Cari beban yang tidak kelihatan dari penghasilannya.', contoh: 'Cicilannya kira-kira selesai kapan?',
  },
  {
    id: 'sanggupSebagian', topik: 'ekonomi', oleh: 'ortu', syarat: perluTambahan, tambahan: true, tanya: 'Kalau dibantu sebagian, apa yang masih sanggup ditanggung?',
    kolom: [{ kunci: 'sanggupSebagian', label: 'Boleh lebih dari satu', jenis: 'banyak', opsi: opsi(['SAKU', 'Uang saku'], ['SERAGAM', 'Seragam'], ['TRANSPORT', 'Transport'], ['BULANAN', 'Uang bulanan'], ['TIDAK_ADA', 'Belum ada']) }],
    gali: 'Jelaskan apa yang ditanggung BQ dan apa yang tidak, supaya tidak ada salah paham.', contoh: 'Seragam dan transport pulang, kira-kira aman?',
  },
  {
    id: 'kunjungan', topik: 'ekonomi', oleh: 'ortu', syarat: perluTambahan, tambahan: true, tanya: 'Bersedia dikunjungi di rumah?',
    petunjuk: 'Bukan syarat. Tujuannya mengenal keluarga.',
    kolom: [{ kunci: 'kunjungan', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['YA', 'Ya, bersedia'], ['DIBICARAKAN', 'Dibicarakan dulu']) }],
    gali: 'Bukan syarat. Tujuannya mengenal keluarga, bukan memeriksa.', contoh: 'Enaknya hari apa kalau kami main ke rumah?',
  },
  // ------------------------------------------------------------------ Tata tertib dan kesiapan mondok
  {
    id: 'inginMondok', topik: 'tatib', oleh: 'anak', tanya: 'Siapa yang paling ingin kamu mondok?', petunjuk: 'Jujur saja, tidak ada jawaban yang salah.',
    kolom: [{ kunci: 'inginMondok', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['AKU', 'Aku sendiri'], ['ORTU', 'Orang tua'], ['KEDUANYA', 'Dua-duanya'], ['RAGU', 'Masih ragu']) }],
    gali: 'Tanyakan lagi saat orang tua tidak di ruangan.', contoh: 'Kalau boleh milih sendiri, kamu tetap mau ke sini?',
  },
  {
    id: 'jauhRumah', topik: 'tatib', oleh: 'anak', tanya: 'Pernah tinggal jauh dari rumah? Paling lama berapa?',
    kolom: [{ kunci: 'jauhRumah', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['BELUM', 'Belum pernah'], ['HARI', 'Beberapa hari'], ['MINGGU', 'Berminggu-minggu'], ['BULAN', 'Berbulan-bulan']) }],
    gali: 'Cari cara anak menenangkan diri saat kangen.', contoh: 'Waktu kangen rumah, apa yang bikin kamu tenang?',
  },
  {
    id: 'hp', topik: 'tatib', oleh: 'anak', tanya: 'Sehari biasanya pegang HP berapa lama?',
    kolom: [{ kunci: 'hp', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['TIDAK', 'Tidak punya HP'], ['BAWAH_1', 'Kurang dari 1 jam'], ['1_3', '1–3 jam'], ['3_6', '3–6 jam'], ['ATAS_6', 'Lebih dari 6 jam']) }],
    gali: 'Jangan menghakimi. Ukur seberapa berat perubahannya nanti.', contoh: 'Paling sering dipakai buat apa?',
  },
  {
    id: 'kesehatan', topik: 'tatib', oleh: 'ortu', tanya: 'Ada penyakit, alergi, obat rutin, atau hal lain yang perlu kami tahu?', petunjuk: 'Hanya dibaca petugas.',
    kolom: [
      { kunci: 'kesehatan', label: 'Pilih salah satu', jenis: 'pilih', opsi: opsi(['TIDAK', 'Tidak ada'], ['ADA', 'Ada']) },
      { kunci: 'kesehatanCerita', label: 'Apa saja?', jenis: 'panjang', petunjuk: 'Nama penyakit atau obat, dan yang perlu dilakukan kalau kambuh', bila: adalah('kesehatan', 'ADA') },
    ],
    gali: 'Catat nama obat, aturan minum, dan tanda bahayanya.', contoh: 'Kalau kambuh, pertolongan pertamanya apa?',
  },
  {
    id: 'rokok', topik: 'tatib', oleh: 'anak', langsung: true, tanya: 'Pernah merokok atau vape?', kolom: [],
    gali: 'Tanyakan tanpa orang tua. Jawaban “pernah” bukan alasan langsung menolak, tetapi jelaskan bahwa di pondok ini termasuk pelanggaran berat.',
    contoh: 'Terakhir kapan? Biasanya bareng siapa?',
  },
  {
    id: 'masalahTeman', topik: 'tatib', oleh: 'anak', langsung: true, tanya: 'Pernah punya masalah besar dengan teman, atau pernah disakiti?', kolom: [],
    gali: 'Tanyakan tanpa orang tua dan dengarkan dulu. Kalau anak bercerita pernah disakiti: jangan menginterogasi, jangan menjanjikan rahasia, dan sampaikan ke pengurus yang ditunjuk hari itu juga.',
    contoh: 'Waktu itu siapa yang kamu ajak cerita?',
  },
  {
    id: 'siapOrtu', topik: 'tatib', oleh: 'ortu', tanya: 'Apa yang siap Anda lakukan selama anak mondok?',
    kolom: [{
      kunci: 'siapOrtu', label: 'Pilih semua yang sanggup', jenis: 'banyak',
      opsi: opsi(['JEMPUT_SAKIT', 'Menjemput saat anak sakit'], ['ANTAR_LIBUR', 'Mengantar dan menjemput saat libur'], ['DATANG', 'Datang saat diundang pondok'], ['DIHUBUNGI', 'Bisa dihubungi kapan saja']),
    }],
    gali: 'Pastikan ada orang kedua yang bisa datang kalau orang tua berhalangan.', contoh: 'Kalau anak sakit dan Ibu sedang kerja, siapa yang bisa ke sini?',
  },
];

/** Langkah formulir keluarga; tata tertib selalu langkah terakhir. */
export const LANGKAH: Record<Bagian, { id: string; label: string; judul: string; pertanyaan: string[] }[]> = {
  ortu: [
    { id: 'anak', label: 'Tentang anak', judul: 'Tentang anak Anda', pertanyaan: ['riwayatSekolah', 'kesehatan', 'siapOrtu'] },
    { id: 'ekonomi', label: 'Ekonomi', judul: 'Ekonomi keluarga', pertanyaan: ['penghasilan', 'kisaran', 'tanggungan', 'penanggung', 'biaya', 'bantuan', 'pengasuh', 'pengeluaran', 'sanggupSebagian', 'kunjungan'] },
    { id: 'tatib', label: 'Tata tertib', judul: 'Tata tertib pondok', pertanyaan: [] },
  ],
  anak: [
    { id: 'kamu', label: 'Tentang kamu', judul: 'Tentang kamu', pertanyaan: ['pelajaran', 'lanjutSekolah', 'ngaji', 'kegiatan', 'bangga'] },
    { id: 'mondok', label: 'Mondok', judul: 'Soal mondok', pertanyaan: ['inginMondok', 'jauhRumah', 'hp'] },
    { id: 'tatib', label: 'Tata tertib', judul: 'Tata tertib pondok', pertanyaan: [] },
  ],
};

export const cariPertanyaan = (id: string): Pertanyaan | undefined => PERTANYAAN.find(p => p.id === id);
export const berlaku = (p: Pertanyaan, k: Konteks, j: Jawaban): boolean => p.syarat?.(k, j) ?? true;
export const kolomTampil = (p: Pertanyaan, j: Jawaban): Kolom[] => p.kolom.filter(k => k.bila?.(j) ?? true);
export const terjawab = (v: NilaiJawaban | undefined): boolean => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);

/** Jawaban yang memunculkan sebuah kolom susulan, untuk formulir kertas yang tidak bisa menyembunyikannya. */
export function pemicuKolom(p: Pertanyaan, k: Kolom): string[] {
  if (!k.bila) return [];
  return p.kolom.flatMap(asal => (asal.opsi ?? [])
    .filter(o => k.bila!({ [asal.kunci]: asal.jenis === 'banyak' ? [o.nilai] : o.nilai })).map(o => o.label));
}
/** Label kolom yang hanya menyuruh memilih; tidak menambah arti pada pertanyaannya. */
export const labelUmum = (label: string): boolean => /^(Pilih (salah satu|semua|yang)|Boleh lebih)/.test(label);

const rupiah = new Intl.NumberFormat('id-ID');
/** Jawaban dalam kata-kata, untuk layar petugas. */
export function tampilJawaban(k: Kolom, v: NilaiJawaban | undefined): string {
  if (!terjawab(v)) return '';
  const label = (n: string) => k.opsi?.find(o => o.nilai === n)?.label ?? n;
  if (Array.isArray(v)) return v.map(label).join(', ');
  if (k.jenis === 'rupiah') return `Rp${rupiah.format(Number(v))}`;
  return k.opsi ? label(String(v)) : String(v);
}
