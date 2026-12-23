import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { TombolIkon } from './Tombol';

/** `aksiTurun` memindahkan tombol ke baris sendiri di HP, untuk halaman dengan lebih dari satu tombol berlabel. */
export function KepalaHalaman({ judul, sub, subTampilDiHp = false, aksi, aksiTurun = false, kembali }: {
  judul: string; sub?: string; subTampilDiHp?: boolean; aksi?: React.ReactNode; aksiTurun?: boolean; kembali?: { href: string; label: string };
}) {
  return (
    <header className={`flex items-center gap-3 ${aksiTurun ? 'flex-wrap sm:flex-nowrap' : ''}`}>
      {kembali && <TombolIkon href={kembali.href} label={kembali.label} ikon={ArrowLeft} varian="polos" className="-ml-2" />}
      <div className="min-w-0 flex-1">
        <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-bq-tinta line-clamp-2 break-words" title={judul}>{judul}</h1>
        {sub && <p className={`${subTampilDiHp ? 'block' : 'hidden sm:block'} text-sm text-bq-redup`}>{sub}</p>}
      </div>
      {aksi && <div className={`flex items-center gap-2 ${aksiTurun ? 'w-full sm:w-auto sm:shrink-0 [&>*]:flex-1 sm:[&>*]:flex-none' : 'shrink-0'}`}>{aksi}</div>}
    </header>
  );
}
