import { labelHariTanggal, romawiBulan } from './tanggal-undangan';

/** Isi undangan wali. Semuanya bisa diubah; tanggal berupa YYYY-MM-DD, jam berupa HH:MM. */
export type Undangan = {
  acara: string; keterangan: string; tanggal: string; jam: string; tempat: string;
  pembuka: string; catatan: string; nomor: string; tanggalSurat: string; jabatan: string; nama: string;
};
export type Penerima = { id: string; nama: string; gender: 'IKHWAN' | 'AKHWAT'; jenjang: string; kelas: string; wa: string | null;
  /** Tahun masuk bila sudah diterima tetapi belum mulai mondok. */
  baru: number | null;
};

/** Desember sampai Mei bersiap atau menjalani semester genap, sisanya semester gasal. */
export function semesterDari(hariIni: string): string {
  const [t, b] = hariIni.split('-').map(Number);
  if (b === 12) return `Semester Genap ${t}/${t + 1}`;
  return b <= 5 ? `Semester Genap ${t - 1}/${t}` : `Semester Gasal ${t}/${t + 1}`;
}

export function undanganAwal(hariIni: string, nama = ''): Undangan {
  return {
    acara: 'Kedatangan Santri dan Pertemuan Wali', keterangan: semesterDari(hariIni), tanggal: '', jam: '13:00',
    tempat: 'Aula Gedung Pusat Baitul Qowwam',
    pembuka: 'Liburan semester segera berakhir dan ananda akan kembali ke pondok. Bersamaan dengan itu, kami mengundang Bapak/Ibu untuk hadir dalam acara:',
    catatan: 'Mengingat pentingnya acara ini, kami mohon Bapak/Ibu datang bersama ananda dan hadir tepat waktu.',
    nomor: '', tanggalSurat: hariIni, jabatan: 'Pengurus Pondok Pesantren Baitul Qowwam', nama,
  };
}

/** Tanda tangan dari Berkas lembaga, atau bawaan aplikasi (sama dengan surat donatur). */
export type Pengesah = { nama: string; ttd: string };

/** Gambar tanda tangan hanya dipasang di atas nama pemiliknya. */
export const ttdUntuk = (u: Undangan, p: Pengesah): string | null => (u.nama.trim() === p.nama ? p.ttd : null);

/** Isian yang wajib ada sebelum undangan dicetak atau dikirim. */
export const yangKurang = (u: Undangan): string[] =>
  ([['acara', 'nama acara'], ['tanggal', 'tanggal acara'], ['jam', 'jam'], ['tempat', 'tempat']] as const).filter(([k]) => !u[k].trim()).map(([, l]) => l);

export const labelJam = (jam: string): string => (jam ? `Pukul ${jam.replace(':', '.')} WIB` : '');

/** Nomor yang diketik apa adanya; bila kosong, disisakan titik-titik untuk ditulis tangan. */
export function nomorUndangan(u: Undangan): string {
  if (u.nomor.trim()) return u.nomor.trim();
  const [t, b] = u.tanggalSurat.split('-').map(Number);
  return b ? `........ /PBQ/${romawiBulan(b)}/${t}` : '................................';
}

/** `nama` null = pesan umum untuk semua wali, misalnya dikirim ke grup. */
export function pesanUndangan(u: Undangan, nama: string | null): string {
  return [
    'Assalamu\'alaikum Wr. Wb.',
    nama ? `Yth. Bapak/Ibu wali dari ananda *${nama}*.` : 'Yth. Bapak/Ibu Wali Santri Baitul Qowwam.',
    u.pembuka.trim(),
    [`*${u.acara.trim()}*`, u.keterangan.trim()].filter(Boolean).join('\n'),
    [`Hari, tanggal: ${labelHariTanggal(u.tanggal)}`, `Waktu: ${labelJam(u.jam)}`, `Tempat: ${u.tempat.trim()}`].join('\n'),
    u.catatan.trim(),
    'Terima kasih atas perhatian dan kehadiran Bapak/Ibu.\nWassalamu\'alaikum Wr. Wb.',
    u.nama.trim() ? `${u.nama.trim()}\n${u.jabatan.trim()}` : u.jabatan.trim(),
  ].filter(Boolean).join('\n\n');
}

export type SaringPenerima = { q: string; gender: 'SEMUA' | 'IKHWAN' | 'AKHWAT'; jenjang: 'SEMUA' | 'SMP' | 'SMA' | 'SMK'; masuk: 'MONDOK' | 'BARU' | 'SEMUA' };

export function saringPenerima(daftar: Penerima[], f: SaringPenerima): Penerima[] {
  const q = f.q.trim().toLowerCase();
  return daftar.filter(p => (f.gender === 'SEMUA' || p.gender === f.gender) && (f.jenjang === 'SEMUA' || p.jenjang === f.jenjang)
    && (f.masuk === 'SEMUA' || (f.masuk === 'BARU') === !!p.baru) && (!q || p.nama.toLowerCase().includes(q)));
}
