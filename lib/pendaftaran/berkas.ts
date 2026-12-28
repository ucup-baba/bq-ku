import type { StatusPendaftaran } from './status';

/**
 * Berkas pendaftaran calon santri: jenis, batas, dan pemeriksaan isi.
 * Dipakai bersama klien & server (tanpa dependensi server).
 */
export const BERKAS_DAFTAR = [
  { kategori: 'KARTU_KELUARGA', label: 'Kartu keluarga', petunjuk: 'Seluruh halaman terlihat dan tulisannya terbaca', wajib: true },
  { kategori: 'AKTA_KELAHIRAN', label: 'Akta kelahiran', petunjuk: 'Akta atas nama calon santri', wajib: true },
  { kategori: 'KTP_ORTU', label: 'KTP orang tua atau wali', petunjuk: 'Ayah, ibu, atau wali yang mendaftarkan', wajib: true },
  { kategori: 'SKL_IJAZAH', label: 'Ijazah atau surat keterangan lulus', petunjuk: 'Belum lulus? Boleh disusulkan nanti', wajib: true },
  { kategori: 'PAS_FOTO', label: 'Pas foto calon santri', petunjuk: 'Wajah menghadap depan, latar polos', wajib: false },
  { kategori: 'KIP_PIP', label: 'Kartu KIP atau PIP', petunjuk: 'Bila punya', wajib: false },
  { kategori: 'SKTM', label: 'Surat keterangan tidak mampu', petunjuk: 'Bila punya', wajib: false },
  { kategori: 'SERTIFIKAT_PRESTASI', label: 'Sertifikat prestasi atau hafalan', petunjuk: 'Bila punya', wajib: false },
] as const;

/** Diminta di halaman wawancara, bukan saat mendaftar (butuh migrasi 0024). */
export const BERKAS_WAWANCARA = [
  { kategori: 'RAPOR_AKHIR', label: 'Rapor semester terakhir', petunjuk: 'Halaman nilai', wajib: false },
  { kategori: 'RAPOR_SEBELUM', label: 'Rapor semester sebelumnya', petunjuk: 'Halaman nilai', wajib: false },
] as const;
export const BERKAS_CALON = [...BERKAS_DAFTAR, ...BERKAS_WAWANCARA] as const;

export type KategoriDaftar = (typeof BERKAS_CALON)[number]['kategori'];
export const KATEGORI_DAFTAR = BERKAS_CALON.map(b => b.kategori) as [KategoriDaftar, ...KategoriDaftar[]];
export const labelBerkasDaftar = (k: string): string => BERKAS_CALON.find(b => b.kategori === k)?.label ?? k;

export const UKURAN_MAKS = 10 * 1024 * 1024;
export const EKSTENSI: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
/** iPhone otomatis mengubah HEIC menjadi JPEG bila hanya tipe ini yang diminta. */
export const TERIMA_BERKAS = 'image/jpeg,image/png,application/pdf';
export const TERIMA_FOTO = 'image/jpeg,image/png';

/** Pesan galat, atau null bila berkas boleh diunggah. */
export function periksaBerkas({ kategori, mime, ukuran }: { kategori: string; mime: string; ukuran: number }): string | null {
  if (!EKSTENSI[mime]) return 'Format berkas harus foto (JPG, PNG) atau PDF';
  if (kategori === 'PAS_FOTO' && mime === 'application/pdf') return 'Pas foto harus berupa foto (JPG atau PNG)';
  if (ukuran <= 0) return 'Berkas kosong. Pilih berkas lain.';
  if (ukuran > UKURAN_MAKS) return 'Ukuran berkas maksimal 10 MB';
  return null;
}

const TANDA: Record<string, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
};

/** Isi berkas benar-benar bertipe `mime`: nama & tipe kiriman browser mudah dipalsukan, byte awalnya tidak. */
export function isiCocok(awal: Uint8Array, mime: string): boolean {
  const t = TANDA[mime];
  return !!t && awal.length >= t.length && t.every((b, i) => awal[i] === b);
}

/** Folder satu calon di storage. Segmen kedua = id santri; dipakai RLS (migrasi 0020). */
export const folderCalon = (santriId: string): string => `pendaftaran/${santriId}`;
export const pathBerkasCalon = (santriId: string, kategori: KategoriDaftar, mime: string, acak: string): string =>
  `${folderCalon(santriId)}/${kategori.toLowerCase()}-${acak}.${EKSTENSI[mime]}`;

/** Path konfirmasi harus persis bentukan `pathBerkasCalon` untuk calon & kategori itu. */
export function pathMilikCalon(path: string, santriId: string, kategori: KategoriDaftar): boolean {
  const awalan = `${folderCalon(santriId)}/${kategori.toLowerCase()}-`;
  return path.startsWith(awalan) && /^[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(path.slice(awalan.length));
}

/**
 * Setelah diterima, berkas yang kurang tetap boleh disusulkan; pas foto tidak, karena sudah menjadi foto resmi santri.
 * Berkas yang sudah disetujui dikunci terpisah, apa pun status pendaftarannya.
 */
export const berkasTerkunci = (status: StatusPendaftaran, kategori: string): boolean =>
  status === 'DITOLAK' || (status === 'DITERIMA' && kategori === 'PAS_FOTO');

export type StatusBerkasCalon = 'belum' | 'menunggu' | 'disetujui' | 'perbaiki';
export type BerkasCalon = { kategori: KategoriDaftar; status: StatusBerkasCalon; catatan: string | null };

/** Status tiap berkas untuk halaman wali. Pas foto tersimpan di kolom foto, jadi tidak punya status periksa. */
export function susunBerkasCalon(
  docs: { kategori: string; statusVerifikasi: string; catatanVerifikasi?: string | null }[], punyaPasFoto: boolean,
  jenis: readonly { kategori: KategoriDaftar }[] = BERKAS_DAFTAR,
): BerkasCalon[] {
  return jenis.map(({ kategori }) => {
    if (kategori === 'PAS_FOTO') return { kategori, status: punyaPasFoto ? 'menunggu' : 'belum', catatan: null };
    const d = docs.find(x => x.kategori === kategori);
    if (!d) return { kategori, status: 'belum', catatan: null };
    const status = d.statusVerifikasi === 'VERIFIED' ? 'disetujui' : d.statusVerifikasi === 'PENDING' ? 'menunggu' : 'perbaiki';
    return { kategori, status, catatan: status === 'perbaiki' ? d.catatanVerifikasi ?? null : null };
  });
}
