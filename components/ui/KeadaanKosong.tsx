import type { Icon } from '@phosphor-icons/react';
import { twMerge } from 'tailwind-merge';
import { IkonUbin, type JenisDoodle, type WarnaUbin } from './IkonUbin';
import { Kartu } from './Kartu';

/** Halaman atau daftar yang belum berisi: apa keadaannya dan apa langkah berikutnya. */
export function KeadaanKosong({ ikon, warna = 'biru', doodle, judul, children, aksi, className }: {
  ikon: Icon; warna?: WarnaUbin; doodle?: JenisDoodle; judul: string; children?: React.ReactNode; aksi?: React.ReactNode; className?: string;
}) {
  return (
    <Kartu className={twMerge('flex flex-col items-center gap-3 p-8 text-center', className)}>
      <IkonUbin ikon={ikon} warna={warna} ukuran="lg" doodle={doodle} />
      <div className="space-y-1">
        <p className="text-sm font-bold text-bq-tinta">{judul}</p>
        {children && <p className="mx-auto max-w-sm text-sm text-bq-redup">{children}</p>}
      </div>
      {aksi}
    </Kartu>
  );
}
