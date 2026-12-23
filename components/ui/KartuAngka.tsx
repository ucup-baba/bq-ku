import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import { twMerge } from 'tailwind-merge';
import { IkonUbin, type JenisDoodle, type WarnaUbin } from './IkonUbin';
import { kelasKartu } from './Kartu';

const kelasIsi = 'goyang-saat-hover block h-full p-3 md:p-4';

/** Satu angka penting. HP: satu baris (ikon, angka, nama) agar ringkas; md+: bertumpuk. */
export function KartuAngka({ ikon, warna, doodle, nilai, label, href, className }: {
  ikon: Icon; warna: WarnaUbin; doodle?: JenisDoodle; nilai: React.ReactNode; label: string; href?: string; className?: string;
}) {
  const kelas = kelasKartu('biasa', twMerge(kelasIsi, href && 'transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru', className));
  const isi = (
    <div className="flex items-center gap-3 md:block">
      <IkonUbin ikon={ikon} warna={warna} ukuran="sm" doodle={doodle} />
      <div className="min-w-0 md:mt-3">
        <p className="text-xl font-black leading-tight tabular-nums text-bq-tinta md:text-2xl">{nilai}</p>
        <p className="text-xs font-semibold leading-snug text-bq-redup">{label}</p>
      </div>
    </div>
  );
  return href ? <Link href={href} className={kelas}>{isi}</Link> : <div className={kelas}>{isi}</div>;
}

/** Deretan angka: semuanya langsung terlihat, dua kolom di HP. */
export function DeretAngka({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return <div role="group" aria-label={label} className={twMerge('grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4', className)}>{children}</div>;
}
