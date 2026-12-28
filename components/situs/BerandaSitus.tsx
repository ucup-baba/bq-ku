'use client';
import Link from 'next/link';
import { ArrowSquareOut, Newspaper, Plus } from '@phosphor-icons/react';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasTombolLembut, TautanUtama } from '@/components/ui/Tombol';
import { statusTayang } from '@/lib/situs/kabar';
import { BarisKabar } from './BarisKabar';
import { useKabar } from './useKabar';

/** Ringkasan website. `kepala` diisi Beranda (sapaan) bagi Humas yang hanya memegang bagian ini. */
export function BerandaSitus({ kepala, alamatSitus }: { kepala?: { judul: string; sub: string }; alamatSitus: string | null }) {
  const { kabar, galat } = useKabar();
  const draf = (kabar ?? []).filter(k => statusTayang(k) === 'DRAF'), terbit = (kabar ?? []).filter(k => k.status === 'TERBIT');
  const bagian = [{ judul: 'Lanjutkan drafnya', daftar: draf.slice(0, 3) }, { judul: 'Kabar terakhir', daftar: terbit.slice(0, 4) }].filter(b => b.daftar.length > 0);
  return (
    <div className="space-y-5">
      <KepalaHalaman judul={kepala?.judul ?? 'Website'} sub={kepala?.sub ?? 'Kabar dan isi situs Baitul Qowwam'} subTampilDiHp aksiTurun
        aksi={<>
          {alamatSitus && <a href={alamatSitus} target="_blank" rel="noopener" className={kelasTombolLembut}><ArrowSquareOut size={18} weight="bold" aria-hidden="true" />Buka situs</a>}
          <TautanUtama href="/situs/kabar/baru" ikon={Plus}>Tulis kabar</TautanUtama>
        </>} />
      {galat && <PesanGalat pesan={galat} />}
      {!kabar && !galat && <div aria-hidden="true" className="space-y-2">{[0, 1, 2].map(i => <div key={i} className="h-20 animate-pulse rounded-kartu bg-slate-200/60 motion-reduce:animate-none dark:bg-slate-800/60" />)}</div>}
      {kabar?.length === 0 && <KeadaanKosong ikon={Newspaper} warna="merah" judul="Belum ada kabar">Kabar pertama bisa dari kegiatan pekan ini: satu foto dan beberapa kalimat sudah cukup.</KeadaanKosong>}
      {bagian.map((b, i) => (
        <section key={b.judul} aria-label={b.judul} className="space-y-2">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-bq-tinta">{b.judul}</h2>
            {i === bagian.length - 1 && kabar!.length > 4 && <Link href="/situs/kabar" className="grid min-h-11 place-items-center text-xs font-bold text-bq-biru hover:underline">Semua kabar ({kabar!.length})</Link>}
          </div>
          <ul className="space-y-2" data-audit-daftar>{b.daftar.map(k => <BarisKabar key={k.id} kabar={k} alamatSitus={alamatSitus} />)}</ul>
        </section>
      ))}
    </div>
  );
}
