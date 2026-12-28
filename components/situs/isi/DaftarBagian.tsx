'use client';
import Link from 'next/link';
import { CaretRight } from '@phosphor-icons/react';
import { kelasKartu } from '@/components/ui/Kartu';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { KELOMPOK_ISI, SUSUNAN, SUSUNAN_REKENING, yangKurang } from '@/lib/situs/formulir';
import { useIsiSitus } from './useIsiSitus';

function Baris({ href, judul, sub, kurang }: { href: string; judul: string; sub: string; kurang?: string }) {
  return (
    <li>
      <Link href={href} className={kelasKartu('biasa', 'tekan flex min-h-16 items-center gap-3 px-4 py-3 hover:border-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru')}>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-bq-tinta">{judul}</span>
          <span className={`block text-xs ${kurang ? 'font-semibold text-orange-700 dark:text-orange-300' : 'text-bq-redup'}`}>{kurang ?? sub}</span>
        </span>
        <CaretRight size={18} weight="bold" aria-hidden="true" className="shrink-0 text-bq-redup" />
      </Link>
    </li>
  );
}

/** Semua bagian situs yang bisa diubah, dengan catatan apa yang masih kosong. */
export function DaftarBagian() {
  const { data, galat } = useIsiSitus();
  const kurang = data ? yangKurang(data.isi, data.rekening) : {};
  return (
    <div className="space-y-5">
      <KepalaHalaman judul="Isi halaman" sub="Tulisan, foto, dan kontak di website" subTampilDiHp />
      {galat && <PesanGalat pesan={galat} />}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {KELOMPOK_ISI.map((k, i) => (
          <section key={k.judul} aria-labelledby={`isi-${i}`} className="space-y-2">
            <h2 id={`isi-${i}`} className="text-sm font-extrabold text-bq-tinta">{k.judul}</h2>
            <ul className="space-y-2">
              {k.bagian.map(b => <Baris key={b} href={`/situs/isi/${b}`} judul={SUSUNAN[b].judul} sub={SUSUNAN[b].sub} kurang={kurang[b]} />)}
              {i === 1 && <Baris href="/situs/isi/rekening" judul={SUSUNAN_REKENING.judul} sub={data && !data.bolehRekening ? 'Hanya bisa diubah Superadmin' : SUSUNAN_REKENING.sub} kurang={kurang.rekening} />}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
