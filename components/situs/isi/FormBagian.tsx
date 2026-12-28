'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowSquareOut, CheckCircle } from '@phosphor-icons/react';
import { Kartu } from '@/components/ui/Kartu';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { bacaDraf, hapusDraf, labelWaktuDraf, simpanDraf } from '@/lib/draf';
import { berempat } from '@/lib/situs/donasi';
import { SUSUNAN, SUSUNAN_REKENING } from '@/lib/situs/formulir';
import { urlGambar } from '@/lib/situs/gambar';
import type { BagianIsi, RekeningSitus } from '@/lib/situs/isi';
import { zodFieldErrors } from '@/lib/validation/errors';
import { isiSitusSchema, rekeningSitusSchema } from '@/lib/validation/situs';
import { KolomIsian } from './KolomIsian';
import { useIsiSitus } from './useIsiSitus';

type Nilai = Record<string, unknown> | unknown[];
/** Draf hanya dipulihkan bila isi di server belum berubah sejak draf itu ditulis. */
type DrafIsi = { dasar: string; nilai: Nilai };

const KEMBALI = { href: '/situs/isi', label: 'Kembali ke isi halaman' };

export function FormBagian({ bagian, alamatSitus }: { bagian: BagianIsi | 'rekening'; alamatSitus: string | null }) {
  const { data, galat } = useIsiSitus();
  const s = bagian === 'rekening' ? SUSUNAN_REKENING : SUSUNAN[bagian];
  if (!data) {
    return (
      <div className="space-y-4">
        <KepalaHalaman judul={s.judul} kembali={KEMBALI} />
        {galat ? <PesanGalat pesan={galat} /> : <div aria-hidden="true" className="h-96 animate-pulse rounded-kartu bg-slate-200/60 motion-reduce:animate-none dark:bg-slate-800/60" />}
      </div>
    );
  }
  if (bagian === 'rekening' && !data.bolehRekening) return <LihatRekening r={data.rekening} />;
  return <Formulir bagian={bagian} awal={bagian === 'rekening' ? data.rekening : data.isi[bagian]} alamatSitus={alamatSitus} />;
}

function Formulir({ bagian, awal, alamatSitus }: { bagian: BagianIsi | 'rekening'; awal: Nilai; alamatSitus: string | null }) {
  const susunan = bagian === 'rekening' ? SUSUNAN_REKENING : SUSUNAN[bagian], kunciDraf = `situs_${bagian}`;
  const [tersimpan, setTersimpan] = useState(awal);
  const [nilai, setNilai] = useState(awal);
  const [versi, setVersi] = useState(0);
  const [dipulihkan, setDipulihkan] = useState<number | null>(null);
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [galatUmum, setGalatUmum] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState(false);
  const [yakin, setYakin] = useState<RekeningSitus | null>(null);
  const formulir = useRef<HTMLDivElement>(null);
  const dasar = JSON.stringify(tersimpan), berubah = JSON.stringify(nilai) !== dasar;

  useEffect(() => {
    const d = bacaDraf<DrafIsi>(kunciDraf);
    if (!d) return;
    if (d.isi.dasar !== JSON.stringify(awal)) { hapusDraf(kunciDraf); return; }
    setNilai(d.isi.nilai); setDipulihkan(d.savedAt); setVersi(v => v + 1);
  }, [kunciDraf, awal]);
  const jaga = useRef<() => void>(() => {});
  jaga.current = () => { if (berubah) simpanDraf<DrafIsi>(kunciDraf, { dasar, nilai }); };
  useEffect(() => { const t = setTimeout(() => jaga.current(), 600); return () => clearTimeout(t); }, [nilai]);
  useEffect(() => () => jaga.current(), []);

  const ubah = (v: Nilai) => { setNilai(v); setPesan(false); };
  const buang = () => { hapusDraf(kunciDraf); setNilai(tersimpan); setDipulihkan(null); setGalat({}); setGalatUmum(null); setVersi(v => v + 1); };
  const tunjukkan = (g: Record<string, string>) => {
    setGalat(g);
    setGalatUmum('Ada isian yang perlu diperbaiki.');
    setTimeout(() => formulir.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(), 0);
  };

  const kirim = async (isi: unknown) => {
    setSibuk(true); setGalatUmum(null);
    const rekening = bagian === 'rekening';
    const res = await fetch(rekening ? '/api/situs/rekening' : '/api/situs/isi', {
      method: rekening ? 'PUT' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rekening ? isi : { bagian, nilai: isi }),
    }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    setSibuk(false); setYakin(null);
    if (res?.ok) { hapusDraf(kunciDraf); setTersimpan(d.data); setNilai(d.data); setDipulihkan(null); setPesan(true); setVersi(v => v + 1); return; }
    if (d?.fields) tunjukkan(d.fields);
    else setGalatUmum(d?.error || 'Tidak bisa terhubung. Isianmu masih aman di perangkat ini, coba lagi sebentar lagi.');
  };
  const simpan = () => {
    const p = (bagian === 'rekening' ? rekeningSitusSchema : isiSitusSchema.shape[bagian]).safeParse(nilai);
    if (!p.success) { tunjukkan(zodFieldErrors(p.error)); return; }
    setGalat({}); setGalatUmum(null);
    if (bagian === 'rekening') setYakin(p.data as RekeningSitus); else kirim(p.data);
  };

  const { kolom } = susunan;
  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <KepalaHalaman judul={susunan.judul} sub={susunan.sub} subTampilDiHp kembali={KEMBALI} />
      {dipulihkan && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 px-4 py-2 text-sm text-bq-tinta dark:bg-sky-900/20">
          <span>Perubahan yang belum disimpan ({labelWaktuDraf(dipulihkan)}) sudah dipulihkan.</span>
          <button type="button" className="min-h-11 font-bold text-bq-biru hover:underline" onClick={buang}>Pakai yang tersimpan</button>
        </div>
      )}
      {pesan && !berubah && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-bq-tinta dark:bg-emerald-900/20">
          <CheckCircle size={20} weight="fill" aria-hidden="true" className="text-bq-hijau" />Perubahannya sudah tampil di situs.
          {alamatSitus && <a href={alamatSitus + susunan.lihat} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1 font-bold text-bq-biru hover:underline">Lihat di situs <ArrowSquareOut size={14} weight="bold" aria-hidden="true" /></a>}
        </div>
      )}
      {galatUmum && <PesanGalat pesan={galatUmum} />}
      <div ref={formulir} key={versi} className="max-w-3xl">
        <Kartu className="space-y-6 p-4 md:p-6">
          {Array.isArray(kolom)
            ? kolom.map(k => <KolomIsian key={k.nama} kolom={k} jalur={k.nama} galat={galat} nilai={(nilai as Record<string, unknown>)[k.nama]} onUbah={v => ubah({ ...(nilai as Record<string, unknown>), [k.nama]: v })} />)
            : <KolomIsian kolom={kolom} jalur="" galat={galat} nilai={nilai} onUbah={v => ubah(v as unknown[])} />}
        </Kartu>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-bq-garis bg-bq-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:sticky lg:-mx-2 lg:bg-bq-bg/95 lg:px-2 lg:pb-3">
        <p className="hidden min-w-0 flex-1 truncate text-sm text-bq-redup sm:block" role="status">{sibuk ? 'Menyimpan…' : berubah ? 'Ada perubahan yang belum disimpan' : ''}</p>
        {berubah && <TombolLembut onClick={buang} disabled={sibuk}>Batalkan</TombolLembut>}
        <TombolUtama onClick={simpan} disabled={sibuk || !berubah} className="flex-1 sm:flex-none">{sibuk ? 'Menyimpan…' : 'Simpan'}</TombolUtama>
      </div>
      <LembarBawah buka={!!yakin} onTutup={() => !sibuk && setYakin(null)} judul="Cocokkan sekali lagi">
        {yakin && (
          <div className="space-y-4">
            <p className="text-sm text-bq-tinta">Donatur akan mengirim uang ke sini. Cocokkan tiap angkanya dengan buku rekening.</p>
            <IsiRekening r={yakin} />
            <TombolUtama className="w-full" disabled={sibuk} onClick={() => kirim(yakin)}>{sibuk ? 'Menyimpan…' : 'Sudah cocok, simpan'}</TombolUtama>
          </div>
        )}
      </LembarBawah>
    </div>
  );
}

function IsiRekening({ r }: { r: RekeningSitus }) {
  return (
    <div className="space-y-3">
      {r.rekening.length === 0 && !r.qris && <p className="text-sm text-bq-redup">Tidak ada rekening maupun QRIS yang tampil.</p>}
      {r.rekening.map((x, i) => (
        <div key={i} className="rounded-2xl border border-bq-garis px-4 py-3">
          <p className="text-sm font-semibold text-bq-redup">{x.bank}</p>
          <p className="text-xl font-extrabold tabular-nums text-bq-tinta">{berempat(x.nomor)}</p>
          <p className="text-sm text-bq-tinta">a.n. {x.nama}</p>
        </div>
      ))}
      {r.qris && <img src={urlGambar(r.qris.path, 640)} alt="Gambar QRIS" className="w-48 rounded-2xl border border-bq-garis" />}
    </div>
  );
}

function LihatRekening({ r }: { r: RekeningSitus }) {
  return (
    <div className="space-y-4">
      <KepalaHalaman judul={SUSUNAN_REKENING.judul} sub="Hanya bisa diubah Superadmin" subTampilDiHp kembali={KEMBALI} />
      <Kartu className="max-w-xl p-4 md:p-6"><IsiRekening r={r} /></Kartu>
    </div>
  );
}
