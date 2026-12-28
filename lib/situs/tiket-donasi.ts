import { createHmac } from 'crypto';
import { bacaSesi, kunciSesi, tandaiSesi } from '@/lib/bagikan/keamanan';

const UMUR_MS = 60 * 60 * 1000;
const kunci = () => createHmac('sha256', kunciSesi()).update('donasi/bukti').digest('hex');

/** Tanda bahwa browser ini yang mengirim kabar `id`, sehingga boleh menyusulkan bukti transfernya selama satu jam. */
export const buatTiket = (id: string, sekarang = Date.now()) => tandaiSesi({ tautanId: id, sampai: sekarang + UMUR_MS }, kunci());

/** Id kabar di dalam tiket yang asli dan belum kedaluwarsa, atau null. */
export function idDariTiket(tiket: string, sekarang = Date.now()): string | null {
  const id = tiket.split('.')[0];
  return bacaSesi(tiket, kunci(), id, sekarang) ? id : null;
}
