const format = (iso: string, opsi: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00+07:00`).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', ...opsi });

/** "3 Januari 2027" */
export const labelTanggal = (iso: string): string => (iso ? format(iso, {}) : '');
/** "Ahad, 3 Januari 2027": hari Minggu ditulis Ahad, seperti kebiasaan pondok. */
export const labelHariTanggal = (iso: string): string => (iso ? format(iso, { weekday: 'long' }).replace('Minggu', 'Ahad') : '');

const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const romawiBulan = (bulan: number): string => ROMAWI[bulan - 1] ?? '';
