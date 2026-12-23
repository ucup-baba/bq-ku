'use client';
import Link from 'next/link';
import { CaretRight } from '@phosphor-icons/react';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { kelasKartu } from '@/components/ui/Kartu';
import { RUANG_TAMPILAN } from '@/components/layout/ikon-ruang';
import type { Room } from '@/lib/auth/rooms';

/** Bingkai kartu satu bagian di beranda: ikon bagian, judul, dan tautan ke halamannya. */
export function KartuBagian({ ruang, judul, href, tautan, className, children }: {
  ruang: Room; judul: string; href: string; tautan: string; className?: string; children: React.ReactNode;
}) {
  const r = RUANG_TAMPILAN[ruang];
  return (
    <section aria-label={judul} className={kelasKartu('biasa', `goyang-saat-hover flex flex-col p-4 md:p-5 ${className ?? ''}`)}>
      <header className="flex items-center gap-3">
        <IkonUbin ikon={r.ikon} warna={r.warna} ukuran="sm" />
        <h2 className="min-w-0 flex-1 truncate text-sm font-extrabold text-bq-tinta">{judul}</h2>
        <Link href={href} className="-my-2 -mr-2 inline-flex h-11 shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-bold text-bq-biru hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
          {tautan} <CaretRight size={12} weight="bold" aria-hidden="true" />
        </Link>
      </header>
      <div className="mt-3 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

export function KerangkaKartu({ className }: { className?: string }) {
  return <div aria-hidden="true" className={`h-52 animate-pulse rounded-kartu bg-slate-200/60 dark:bg-slate-800/60 motion-reduce:animate-none ${className ?? ''}`} />;
}
