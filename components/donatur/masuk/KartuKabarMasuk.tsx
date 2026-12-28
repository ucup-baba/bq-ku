import Link from 'next/link';
import { twMerge } from 'tailwind-merge';
import { kelasKartu } from '@/components/ui/Kartu';
import { TautanUtama, TombolLembut } from '@/components/ui/Tombol';
import { namaKabar, tautanTanya, waktuKabar, type KabarMasuk } from '@/lib/donatur/kabar-masuk';
import { nomorTampil } from '@/lib/situs/kontak';
import { NAMA_UNTUK, rupiah } from '@/lib/situs/donasi';
import { labelSapaan } from '@/lib/surat/data';

const kelasTautan = 'inline-flex min-h-11 items-center text-xs font-bold text-bq-biru hover:underline';

export function KartuKabarMasuk({ kabar: k, sibuk, onTandai }: {
  kabar: KabarMasuk; sibuk: boolean; onTandai: (status: 'BARU' | 'TIDAK_KETEMU') => void;
}) {
  const nama = namaKabar(k);
  return (
    <li className={kelasKartu('biasa', 'flex flex-col gap-3 p-4 md:p-5')}>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 break-words text-xl font-extrabold tabular-nums tracking-tight text-bq-tinta md:text-2xl">{rupiah(k.nominal)}</p>
        <p className={twMerge('shrink-0 rounded-full px-3 py-1 text-xs font-bold', k.untuk === 'INFAK' ? 'bg-slate-100 text-bq-redup dark:bg-white/5' : 'bg-orange-100 text-bq-jingga dark:bg-orange-900/40')}>{NAMA_UNTUK[k.untuk]}</p>
      </div>
      <div className="space-y-0.5 text-sm">
        <p className="break-words font-bold text-bq-tinta">{nama}</p>
        <p className="tabular-nums text-bq-redup">{nomorTampil(k.noWa)}</p>
        <p className="text-bq-redup">{k.lewat ? `Lewat ${k.lewat}, ` : ''}{waktuKabar(k.createdAt)}</p>
        <p className="break-words text-xs text-bq-redup">
          {k.donatur ? <>Sudah ada di daftar donatur: <strong className="text-bq-tinta">{labelSapaan(k.donatur.sapaan)} {k.donatur.nama}</strong></> : 'Nomor ini belum ada di daftar donatur.'}
        </p>
      </div>
      {(k.adaBukti || k.status !== 'COCOK') && (
        <div className="-my-1 flex flex-wrap gap-x-5">
          {k.adaBukti
            ? <a href={`/api/donatur/masuk/${k.id}/bukti`} target="_blank" rel="noreferrer" aria-label={`Lihat bukti transfer ${nama}`} className={kelasTautan}>Lihat bukti</a>
            : <span className="inline-flex min-h-11 items-center text-xs text-bq-redup">Tanpa bukti transfer</span>}
          {k.status !== 'COCOK' && <a href={tautanTanya(k)} target="_blank" rel="noreferrer" aria-label={`Tanya ${nama} lewat WhatsApp`} className={kelasTautan}>Tanya lewat WhatsApp</a>}
        </div>
      )}
      {/* Tombol menempel di dasar kartu supaya sejajar saat dua kartu bersebelahan. */}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        {k.status === 'BARU' && <>
          <TautanUtama href={`/donatur/surat/baru?masuk=${k.id}`} className="flex-1">Cocok, buat surat</TautanUtama>
          <TombolLembut onClick={() => onTandai('TIDAK_KETEMU')} disabled={sibuk}>Tidak ketemu</TombolLembut>
        </>}
        {k.status === 'TIDAK_KETEMU' && <>
          <TombolLembut onClick={() => onTandai('BARU')} disabled={sibuk}>Periksa lagi</TombolLembut>
          <p className="min-w-40 flex-1 text-xs text-bq-redup">Terhapus sendiri 90 hari setelah ditandai{k.adaBukti ? ', termasuk buktinya' : ''}.</p>
        </>}
        {k.status === 'COCOK' && (k.suratId
          ? <Link href={`/donatur/surat/${k.suratId}`} aria-label={`Lihat surat untuk ${nama}`} className={kelasTautan}>Lihat suratnya</Link>
          : <>
            <TombolLembut onClick={() => onTandai('BARU')} disabled={sibuk}>Periksa lagi</TombolLembut>
            <p className="min-w-40 flex-1 text-xs text-bq-redup">Suratnya sudah dihapus.</p>
          </>)}
      </div>
    </li>
  );
}
