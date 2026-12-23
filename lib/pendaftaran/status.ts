export type StatusPendaftaran = 'CALON' | 'DITERIMA' | 'DITOLAK';

export const LABEL_STATUS: Record<StatusPendaftaran, string> = {
  CALON: 'Calon', DITERIMA: 'Diterima', DITOLAK: 'Tidak diterima',
};

/** Sudah menjadi santri. Kolom kosong berarti data lama sebelum ada pendaftaran, jadi dihitung diterima. */
export const sudahSantri = (s: { statusPendaftaran?: StatusPendaftaran | null }): boolean =>
  (s.statusPendaftaran ?? 'DITERIMA') === 'DITERIMA';

export type PengaturanPendaftaran = { buka: boolean; tahunMasuk: number; kontakWa: string | null };

/** Membaca nilai jsonb pengaturan apa adanya; bentuk yang tidak dikenal dianggap tertutup. */
export function bacaPengaturan(nilai: unknown, sekarang = new Date()): PengaturanPendaftaran {
  const n = (nilai && typeof nilai === 'object' ? nilai : {}) as Record<string, unknown>;
  return {
    buka: n.buka === true,
    tahunMasuk: typeof n.tahunMasuk === 'number' && Number.isInteger(n.tahunMasuk) ? n.tahunMasuk : sekarang.getFullYear() + 1,
    kontakWa: typeof n.kontakWa === 'string' && n.kontakWa ? n.kontakWa : null,
  };
}

/** Tanggal menurut WIB: pendaftar dini hari tidak tercatat sebagai kemarin (server memakai UTC). */
export const tanggalWib = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }) : '-';

/** Tahun ajaran dari tahun masuk: 2027 → "2027/2028". */
export const tahunAjaran = (tahunMasuk: number): string => `${tahunMasuk}/${tahunMasuk + 1}`;
