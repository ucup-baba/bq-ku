/** Tautan tanda bukti yang dibuat di perangkat ini, supaya wali bisa kembali tanpa mencari tautannya. */
const KUNCI = 'bq_bukti_daftar';
const MAKS = 5;
export type BuktiTersimpan = { token: string; nomor: string; nama: string };

const sah = (x: unknown): x is BuktiTersimpan => {
  const b = x as BuktiTersimpan | null;
  return !!b && typeof b.token === 'string' && /^[\w-]{40,60}$/.test(b.token) && typeof b.nomor === 'string' && typeof b.nama === 'string';
};

export function bacaBukti(): BuktiTersimpan[] {
  try {
    const x = JSON.parse(localStorage.getItem(KUNCI) ?? '[]');
    return Array.isArray(x) ? x.filter(sah).slice(0, MAKS) : [];
  } catch { return []; }
}

const tulis = (l: BuktiTersimpan[]) => { try { localStorage.setItem(KUNCI, JSON.stringify(l)); } catch { /* storage diblokir */ } };
export const simpanBukti = (b: BuktiTersimpan) => tulis([b, ...bacaBukti().filter(x => x.nomor !== b.nomor)].slice(0, MAKS));
export const lupakanBukti = (nomor: string) => tulis(bacaBukti().filter(x => x.nomor !== nomor));
