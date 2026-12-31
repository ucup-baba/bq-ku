import { twMerge } from 'tailwind-merge';
import { tahunSantriBaru } from '@/lib/santri/baru';

/** Tanda untuk yang sudah diterima tetapi belum mulai mondok. */
export function TandaSantriBaru({ santri, className }: { santri: { tahunMasuk?: number | null; jenjang: string }; className?: string }) {
  const tahun = tahunSantriBaru(santri);
  if (!tahun) return null;
  return <span className={twMerge('inline-block whitespace-nowrap rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-200', className)}>Santri baru {tahun}</span>;
}
