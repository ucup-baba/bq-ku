import { twMerge } from 'tailwind-merge';
import { LABEL_STATUS, type StatusPendaftaran } from '@/lib/pendaftaran/status';

const WARNA: Record<StatusPendaftaran, string> = {
  CALON: 'bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200',
  DITERIMA: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200',
  DITOLAK: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
};

export function LencanaStatus({ status, className }: { status: StatusPendaftaran; className?: string }) {
  return <span className={twMerge('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold', WARNA[status], className)}>{LABEL_STATUS[status]}</span>;
}
