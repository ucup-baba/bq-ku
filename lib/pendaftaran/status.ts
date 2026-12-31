export type StatusPendaftaran = 'CALON' | 'DITERIMA' | 'DITOLAK';

export const LABEL_STATUS: Record<StatusPendaftaran, string> = {
  CALON: 'Calon', DITERIMA: 'Diterima', DITOLAK: 'Tidak diterima',
};

/** Sudah menjadi santri. Kolom kosong berarti data lama sebelum ada pendaftaran, jadi dihitung diterima. */
export const sudahSantri = (s: { statusPendaftaran?: StatusPendaftaran | null }): boolean =>
  (s.statusPendaftaran ?? 'DITERIMA') === 'DITERIMA';

export type PengaturanPendaftaran = {
  buka: boolean; tahunMasuk: number; kontakWa: string | null;
  /** Hari terakhir daftar ulang (YYYY-MM-DD) dan tempatnya, disebut di kabar untuk calon yang diterima. */
  daftarUlangSampai: string | null; daftarUlangTempat: string | null;
};

/** Membaca nilai jsonb pengaturan apa adanya; bentuk yang tidak dikenal dianggap tertutup. */
export function bacaPengaturan(nilai: unknown, sekarang = new Date()): PengaturanPendaftaran {
  const n = (nilai && typeof nilai === 'object' ? nilai : {}) as Record<string, unknown>;
  return {
    buka: n.buka === true,
    tahunMasuk: typeof n.tahunMasuk === 'number' && Number.isInteger(n.tahunMasuk) ? n.tahunMasuk : sekarang.getFullYear() + 1,
    kontakWa: typeof n.kontakWa === 'string' && n.kontakWa ? n.kontakWa : null,
    daftarUlangSampai: typeof n.daftarUlangSampai === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(n.daftarUlangSampai) ? n.daftarUlangSampai : null,
    daftarUlangTempat: typeof n.daftarUlangTempat === 'string' && n.daftarUlangTempat ? n.daftarUlangTempat : null,
  };
}

/** Tanggal menurut WIB: pendaftar dini hari tidak tercatat sebagai kemarin (server memakai UTC). */
export const tanggalWib = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }) : '-';

/** Tahun ajaran dari tahun masuk: 2027 → "2027/2028". */
export const tahunAjaran = (tahunMasuk: number): string => `${tahunMasuk}/${tahunMasuk + 1}`;

/** "paling lambat Minggu, 21 Februari 2027 di kantor pondok"; null bila tanggalnya belum ditentukan. */
export function waktuDaftarUlang(p: Pick<PengaturanPendaftaran, 'daftarUlangSampai' | 'daftarUlangTempat'>): string | null {
  if (!p.daftarUlangSampai) return null;
  const tgl = new Date(`${p.daftarUlangSampai}T00:00:00+07:00`).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return `paling lambat ${tgl}${p.daftarUlangTempat ? ` di ${p.daftarUlangTempat}` : ''}`;
}

/** Masa berlaku tautan wali: cukup dari hari pertama mendaftar sampai daftar ulang. */
export const HARI_TAUTAN = 180;
