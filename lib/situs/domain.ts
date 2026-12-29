export type RuteSitus =
  | { jenis: 'tulis-ulang'; ke: string }
  | { jenis: 'tolak' }
  | { jenis: 'lewat' };

/** `SITUS_HOST` berisi daftar hostname dipisah koma, yang pertama dipakai sebagai alamat resmi. Kosong = situs tidak aktif. */
export function hostSitus(host: string | null, daftar = process.env.SITUS_HOST): boolean {
  if (!host || !daftar) return false;
  const nama = host.split(':')[0].toLowerCase();
  return daftar.split(',').map(h => h.trim().toLowerCase()).includes(nama);
}

/** Alamat lengkap dari host pertama di daftar env; null bila kosong. */
function alamatHost(daftar: string | undefined): string | null {
  const host = daftar?.split(',')[0].trim().toLowerCase();
  if (!host) return null;
  return /(^|\.)localhost$/.test(host) ? `http://${host}:3000` : `https://${host}`;
}
/** Alamat resmi situs, untuk canonical, sitemap, dan tautan dari dasbor. */
export const alamatSitus = (daftar = process.env.SITUS_HOST) => alamatHost(daftar);
/** Selama alamat resminya masih `*.vercel.app`, situs ini percobaan dan tidak boleh muncul di mesin pencari. */
export const situsPercobaan = (daftar = process.env.SITUS_HOST) => !!alamatHost(daftar)?.endsWith('.vercel.app');
export const alamatPerpus = (daftar = process.env.PERPUS_HOST) => alamatHost(daftar);

const BERKAS_SITUS: Record<string, string> = {
  '/manifest.webmanifest': '/situsbq/manifest',
  '/robots.txt': '/situsbq/robots',
  '/sitemap.xml': '/situsbq/sitemap.xml',
};

/**
 * API dan halaman dasbor ditolak karena penjaga ruangan tidak berjalan di host situs.
 * Yang terbuka hanya `/api/situs-publik` (kabar donasi), yang menjaga dirinya sendiri.
 */
export function ruteHostSitus(pathname: string): RuteSitus {
  if (pathname.startsWith('/_next/') || /^\/api\/situs-publik(\/|$)/.test(pathname)) return { jenis: 'lewat' };
  if (/^\/(api|auth|situsbq|perpusbq)(\/|$)/.test(pathname)) return { jenis: 'tolak' };
  if (BERKAS_SITUS[pathname]) return { jenis: 'tulis-ulang', ke: BERKAS_SITUS[pathname] };
  return { jenis: 'tulis-ulang', ke: pathname === '/' ? '/situsbq' : `/situsbq${pathname}` };
}
