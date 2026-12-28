import Link from 'next/link';
import { ArrowSquareOut, Newspaper } from '@phosphor-icons/react';
import { kelasKartu } from '@/components/ui/Kartu';
import type { BarisKabarRingkas } from '@/lib/db/situs-repo';
import { labelWaktuDraf } from '@/lib/draf';
import { urlGambar } from '@/lib/situs/gambar';
import { NAMA_KATEGORI, statusTayang, tanggalKabar } from '@/lib/situs/kabar';

/** Satu kabar di daftar: seluruh barisnya membuka layar ubah, tombol di kanan membuka halamannya di situs. */
export function BarisKabar({ kabar: k, alamatSitus }: { kabar: BarisKabarRingkas; alamatSitus: string | null }) {
  const status = statusTayang(k);
  return (
    <li className={kelasKartu('biasa', 'relative flex items-center gap-3 p-3')}>
      <span className="grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-bq-redup dark:bg-slate-800">
        {k.sampul ? <img src={urlGambar(k.sampul.path, 640)} alt="" loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: `${k.sampul.x}% ${k.sampul.y}%` }} /> : <Newspaper size={22} weight="duotone" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <Link href={`/situs/kabar/${k.id}`} className="line-clamp-2 text-sm font-bold leading-snug text-bq-tinta before:absolute before:inset-0 before:rounded-kartu focus:outline-none focus-visible:before:ring-2 focus-visible:before:ring-bq-biru">{k.judul}</Link>
        <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-bq-redup">
          <span className={`font-bold ${status === 'DRAF' ? 'text-bq-jingga' : status === 'TERJADWAL' ? 'text-bq-biru' : 'text-bq-hijau'}`}>{status === 'DRAF' ? 'Draf' : status === 'TERJADWAL' ? 'Terjadwal' : 'Tayang'}</span>
          <span>{NAMA_KATEGORI[k.kategori]}</span>
          <span>{status === 'DRAF' ? `diubah ${labelWaktuDraf(Date.parse(k.updatedAt))}` : tanggalKabar(k.terbitPada!)}</span>
        </p>
      </div>
      {status === 'TAYANG' && alamatSitus && (
        <a href={`${alamatSitus}/kabar/${k.slug}`} target="_blank" rel="noopener" aria-label={`Lihat "${k.judul}" di situs`} title="Lihat di situs"
          className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-bq-redup hover:bg-slate-100 hover:text-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru dark:hover:bg-slate-800"><ArrowSquareOut size={18} weight="bold" aria-hidden="true" /></a>
      )}
    </li>
  );
}
