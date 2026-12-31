/** Biaya penuh tahun ajaran 2027/2028, sesuai hasil rapat pengurus. */
export const UANG_MASUK = 2_000_000;
export const SPP = 700_000;

const rupiah = (n: number) => `Rp${new Intl.NumberFormat('id-ID').format(n)}`;
export const BIAYA_PENUH = `uang masuk ${rupiah(UANG_MASUK)} dan SPP ${rupiah(SPP)} per bulan`;
