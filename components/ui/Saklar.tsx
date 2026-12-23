'use client';
import { twMerge } from 'tailwind-merge';

/** Saklar nyala/mati. Seluruh baris (tulisan dan saklarnya) bisa ditekan, tinggi 44px. */
export function Saklar({ nyala, onUbah, label, disabled, className }: {
  nyala: boolean; onUbah: (v: boolean) => void; label: string; disabled?: boolean; className?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={nyala} disabled={disabled} onClick={() => onUbah(!nyala)}
      className={twMerge('inline-flex min-h-11 items-center gap-3 rounded-xl text-left text-sm font-semibold text-bq-tinta disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru', className)}>
      <span className="min-w-0">{label}</span>
      <GambarSaklar nyala={nyala} />
    </button>
  );
}

/** Gambar saklarnya saja, untuk baris yang sudah berupa tombol sendiri. */
export function GambarSaklar({ nyala }: { nyala: boolean }) {
  return (
    <span aria-hidden="true" className={`inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${nyala ? 'bg-bq-tombol' : 'bg-slate-400 dark:bg-slate-600'}`}>
      <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${nyala ? 'translate-x-5' : ''}`} />
    </span>
  );
}
