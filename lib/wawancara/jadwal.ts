import type { StatusPendaftaran } from '@/lib/pendaftaran/status';

const WIB = 'Asia/Jakarta';

/** "2027-01-09" + "09:00" menurut WIB → ISO; null bila tanggal atau jamnya tidak ada di kalender. */
export function waktuJadwal(tanggal: string, jam: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) return null;
  const t = new Date(`${tanggal}T${jam}:00+07:00`);
  return !Number.isNaN(t.getTime()) && pecahJadwal(t.toISOString()).tanggal === tanggal ? t.toISOString() : null;
}

export function pecahJadwal(iso: string | null | undefined): { tanggal: string; jam: string } {
  if (!iso) return { tanggal: '', jam: '' };
  const b = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: WIB, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso)).map(p => [p.type, p.value]));
  return { tanggal: `${b.year}-${b.month}-${b.day}`, jam: `${b.hour}:${b.minute}` };
}

/** "Sabtu, 9 Januari 2027 pukul 09.00 WIB". */
export function labelJadwal(iso: string): string {
  const tgl = new Date(iso).toLocaleDateString('id-ID', { timeZone: WIB, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return `${tgl} pukul ${pecahJadwal(iso).jam.replace(':', '.')} WIB`;
}

/** Wawancara hanya hari Sabtu dan Minggu. */
export const akhirPekan = (tanggal: string): boolean => [0, 6].includes(new Date(`${tanggal}T00:00:00Z`).getUTCDay());

/** "9 Jan, 09.00", untuk daftar yang sempit. */
export function labelJadwalPendek(iso: string): string {
  const tgl = new Date(iso).toLocaleDateString('id-ID', { timeZone: WIB, day: 'numeric', month: 'short' });
  return `${tgl}, ${pecahJadwal(iso).jam.replace(':', '.')}`;
}

export type RingkasWawancara = {
  santriId: string; ortuDikirimAt: string | null; anakDikirimAt: string | null; jadwalAt: string | null; selesaiAt: string | null;
  /** Bertanya kepada orang tua. */
  pengurus?: string | null;
  /** Menemani anak dan mencatat. */
  petugas?: string | null;
};

/** "Pak A dan Mbak B"; kosong bila belum ditentukan. */
export const timWawancara = (w: Pick<RingkasWawancara, 'pengurus' | 'petugas'>): string => [w.pengurus, w.petugas].filter(Boolean).join(' dan ');

/** Lama satu wawancara. Dalam rentang ini pengurus dan petugasnya tidak bisa dijadwalkan untuk keluarga lain. */
export const MENIT_WAWANCARA = 75;

/** Satu keterangan pendek untuk daftar pendaftar. */
export function keadaanWawancara(w: RingkasWawancara | undefined): string {
  if (w?.selesaiAt) return 'Sudah wawancara';
  if (w?.jadwalAt) return `Wawancara ${labelJadwalPendek(w.jadwalAt)}${timWawancara(w) && ` bersama ${timWawancara(w)}`}`;
  const n = [w?.ortuDikirimAt, w?.anakDikirimAt].filter(Boolean).length;
  return n === 2 ? 'Formulir terisi, belum dijadwalkan' : n === 1 ? 'Formulir terisi sebagian' : 'Formulir wawancara belum diisi';
}

/** Keluarga hanya mengisi selama statusnya masih calon. */
export const bolehMengisi = (status: StatusPendaftaran): boolean => status === 'CALON';
