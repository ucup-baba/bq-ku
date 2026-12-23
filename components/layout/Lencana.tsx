import { twMerge } from 'tailwind-merge';
import { labelLencana } from '@/lib/notifikasi/jenis';

/** Angka tugas kecil di menu. Tidak tampil bila 0; dibacakan sebagai "3 perlu ditindaklanjuti". */
export function Lencana({ jumlah, lembut = false, className }: {
  jumlah: number;
  /** Di daftar menu dipakai warna lembut supaya beberapa lencana sekaligus tidak berebut perhatian. */
  lembut?: boolean; className?: string;
}) {
  if (jumlah <= 0) return null;
  return (
    <span className={twMerge('inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-extrabold leading-none tabular-nums',
      lembut ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200' : 'bg-rose-600 text-white', className)}>
      <span aria-hidden="true">{labelLencana(jumlah)}</span>
      <span className="sr-only">{jumlah} perlu ditindaklanjuti</span>
    </span>
  );
}
