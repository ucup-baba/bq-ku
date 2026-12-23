/** Preferensi sidebar per perangkat. Ciut disimpan di cookie agar server langsung merender lebar yang benar. */
export const COOKIE_SIDEBAR = 'bq_sidebar';
const KUNCI_LIPAT = 'bq_menu_lipat';

export const ciutDariCookie = (nilai: string | undefined): boolean => nilai === 'ciut';
export const cookieSidebar = (ciut: boolean): string => `${COOKIE_SIDEBAR}=${ciut ? 'ciut' : 'lebar'}; path=/; max-age=31536000; samesite=lax`;

/** Kelompok yang pernah dibuka/ditutup pengguna: { perpus: true } = terbuka. */
export type StatusLipat = Record<string, boolean>;

export function bacaLipat(s: Pick<Storage, 'getItem'> | null): StatusLipat {
  try {
    const x = JSON.parse(s?.getItem(KUNCI_LIPAT) ?? '{}');
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  } catch { return {}; }
}

export function simpanLipat(s: Pick<Storage, 'setItem'> | null, v: StatusLipat): void {
  try { s?.setItem(KUNCI_LIPAT, JSON.stringify(v)); } catch { /* storage diblokir — abaikan */ }
}

export function storageAman(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

/** Kelompok panjang dilipat dulu agar sidebar tidak perlu digulir; kelompok halaman aktif selalu terbuka. */
const MAKS_TERBUKA = 5;
export function kelompokTerbuka(k: { id: string; item: unknown[] }, aktif: string, tunggal: boolean, pilihan: StatusLipat): boolean {
  if (k.id in pilihan) return pilihan[k.id];
  return tunggal || k.id === aktif || k.item.length <= MAKS_TERBUKA;
}
