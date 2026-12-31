/** Tanggal hari ini di Indonesia (WIB), YYYY-MM-DD. */
export const hariIniWib = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

/**
 * Tahun masuk santri yang sudah diterima tetapi belum mulai mondok, atau null.
 * Tahun ajaran dimulai 1 Juli, jadi tandanya hilang sendiri tanpa perlu diubah panitia.
 */
export function tahunSantriBaru(s: { tahunMasuk?: number | null; jenjang: string }, hariIni: string = hariIniWib()): number | null {
  return s.jenjang !== 'ALUMNI' && s.tahunMasuk && hariIni < `${s.tahunMasuk}-07-01` ? s.tahunMasuk : null;
}
