'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLineUp, ArrowUp, Images, Plus, Trash } from '@phosphor-icons/react';
import { Kartu } from '@/components/ui/Kartu';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { Saklar } from '@/components/ui/Saklar';
import { kelasTombolUtama, TombolIkon, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { kelasInput } from '@/components/ui/kelas';
import type { FotoGaleri } from '@/lib/db/situs-galeri-repo';
import { urlGambar } from '@/lib/situs/gambar';
import { unggahGambar } from '@/lib/situs/unggah';

async function minta<T>(url: string, method = 'GET', isi?: unknown): Promise<T> {
  const res = await fetch(url, { method, ...(isi === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }) }).catch(() => null);
  if (!res) throw new Error('Tidak bisa terhubung. Periksa internetnya, lalu coba lagi.');
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Object.values((d.fields ?? {}) as Record<string, string>)[0] ?? d.error ?? 'Gagal menyimpan. Coba lagi.');
  return d.data;
}

export function GaleriSitus() {
  const [foto, setFoto] = useState<FotoGaleri[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [unggah, setUnggah] = useState<{ ke: number; dari: number } | null>(null);
  /** Foto yang menunggu jawaban soal izin sebelum tampil. */
  const [tanya, setTanya] = useState<string[] | null>(null);
  const [hapus, setHapus] = useState<FotoGaleri | null>(null);
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => { minta<FotoGaleri[]>('/api/situs/galeri').then(setFoto, e => setGalat(e.message)); }, []);

  /** Dikerjakan bergiliran, jadi mengetik keterangan lalu langsung menekan saklar tidak ada yang terlewat. */
  const antre = useRef(Promise.resolve());
  const coba = (kerja: () => Promise<void>) => {
    antre.current = antre.current.then(async () => {
      setGalat(null); setSibuk(true);
      try { await kerja(); } catch (e) { setGalat((e as Error).message); }
      setSibuk(false);
    });
  };
  const kini = useRef(foto);
  kini.current = foto;
  const ganti = (f: FotoGaleri) => setFoto(l => l && l.map(x => (x.id === f.id ? f : x)));
  const tambah = (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = [...(e.target.files ?? [])];
    e.target.value = '';
    if (berkas.length) coba(async () => {
      try {
        for (const [i, b] of berkas.entries()) {
          setUnggah({ ke: i + 1, dari: berkas.length });
          const f = await minta<FotoGaleri>('/api/situs/galeri', 'POST', { foto: { ...(await unggahGambar(b)), alt: '', x: 50, y: 50 } });
          setFoto(l => [f, ...(l ?? [])]);
        }
      } finally { setUnggah(null); }
    });
  };
  const ubah = (id: string, p: { keterangan?: string; tampil?: boolean; izin?: true }) => coba(async () => ganti(await minta(`/api/situs/galeri/${id}`, 'PATCH', p)));
  const tampilkan = (id: string[]) => coba(async () => {
    for (const x of id) ganti(await minta(`/api/situs/galeri/${x}`, 'PATCH', { tampil: true, izin: true }));
    setTanya(null);
  });
  const pindah = (id: string, geser: -1 | 1 | 'depan') => coba(async () => {
    const lama = kini.current!, i = lama.findIndex(f => f.id === id), ke = geser === 'depan' ? 0 : i + geser;
    if (i < 0 || ke < 0 || ke >= lama.length) return;
    const baru = [...lama];
    baru.splice(ke, 0, ...baru.splice(i, 1));
    setFoto(baru);
    try { await minta('/api/situs/galeri/urutan', 'PUT', { id: baru.map(f => f.id) }); } catch (e) { setFoto(lama); throw e; }
  });
  const buang = (f: FotoGaleri) => coba(async () => {
    await minta(`/api/situs/galeri/${f.id}`, 'DELETE');
    setFoto(l => l && l.filter(x => x.id !== f.id));
    setHapus(null);
  });

  const belum = (foto ?? []).filter(f => !f.tampil);
  return (
    <div className="space-y-4">
      <KepalaHalaman judul="Galeri" sub="Foto kegiatan di website, yang paling atas tampil lebih dulu" subTampilDiHp
        aksi={<label className={`${kelasTombolUtama} cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru`}>
          <Plus size={18} weight="bold" aria-hidden="true" /><span role="status">{unggah ? `Mengunggah ${unggah.ke} dari ${unggah.dari}…` : 'Tambah foto'}</span>
          <input type="file" accept="image/*" multiple className="sr-only" disabled={sibuk || !foto} onChange={tambah} />
        </label>} />
      {galat && <PesanGalat pesan={galat} />}
      {!foto && !galat && <div aria-hidden="true" className="h-64 animate-pulse rounded-kartu bg-slate-200/60 motion-reduce:animate-none dark:bg-slate-800/60" />}
      {foto?.length === 0 && <KeadaanKosong ikon={Images} warna="merah" judul="Belum ada foto">Pilih beberapa foto kegiatan sekaligus. Fotonya belum tampil sebelum kamu nyalakan.</KeadaanKosong>}
      {belum.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 px-4 py-2 text-sm text-bq-tinta dark:bg-sky-900/20">
          <span>{belum.length} foto belum tampil di situs.</span>
          <button type="button" disabled={sibuk} className="min-h-11 font-bold text-bq-biru hover:underline" onClick={() => setTanya(belum.map(f => f.id))}>Tampilkan semua</button>
        </div>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-audit-daftar>
        {foto?.map((f, i) => {
          const sebutan = f.keterangan || `foto ${i + 1}`;
          return (
            <li key={f.id}>
              <Kartu className="overflow-hidden">
                <img src={urlGambar(f.foto.path, 640)} alt={f.keterangan} loading="lazy" className={`aspect-[4/3] w-full bg-slate-100 object-contain dark:bg-slate-800 ${f.tampil ? '' : 'opacity-60'}`} />
                <div className="space-y-2 p-3">
                  <input className={kelasInput} defaultValue={f.keterangan} maxLength={200} placeholder="Keterangan, misalnya: Outbound, Mei 2026" aria-label={`Keterangan ${sebutan}`}
                    onBlur={e => { const v = e.target.value.trim(); if (v !== f.keterangan) ubah(f.id, { keterangan: v }); }} />
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <Saklar label="Tampil di situs" nyala={f.tampil} onUbah={v => { if (!v) ubah(f.id, { tampil: false }); else if (f.izin) tampilkan([f.id]); else setTanya([f.id]); }} />
                    <div className="flex">
                      <TombolIkon ikon={ArrowLineUp} label={`Ke paling depan: ${sebutan}`} varian="polos" ukuran="sm" disabled={i === 0} onClick={() => pindah(f.id, 'depan')} />
                      <TombolIkon ikon={ArrowUp} label={`Majukan ${sebutan}`} varian="polos" ukuran="sm" disabled={i === 0} onClick={() => pindah(f.id, -1)} />
                      <TombolIkon ikon={ArrowDown} label={`Mundurkan ${sebutan}`} varian="polos" ukuran="sm" disabled={i === foto.length - 1} onClick={() => pindah(f.id, 1)} />
                      <TombolIkon ikon={Trash} label={`Hapus ${sebutan}`} varian="polos" ukuran="sm" onClick={() => setHapus(f)} />
                    </div>
                  </div>
                </div>
              </Kartu>
            </li>
          );
        })}
      </ul>
      {tanya && <LembarIzin jumlah={tanya.length} sibuk={sibuk} galat={galat} onTutup={() => setTanya(null)} onSetuju={() => tampilkan(tanya)} />}
      <LembarBawah buka={!!hapus} onTutup={() => setHapus(null)} judul="Hapus foto ini?">
        {hapus && (
          <div className="space-y-4">
            <img src={urlGambar(hapus.foto.path, 640)} alt={hapus.keterangan} className="max-h-56 rounded-2xl" />
            <p className="text-sm text-bq-tinta">Fotonya hilang untuk selamanya. Kalau hanya ingin menyembunyikannya, matikan “Tampil di situs”.</p>
            <div className="flex gap-2">
              <TombolLembut className="flex-1 border-rose-300 text-rose-700 hover:border-rose-500 hover:text-rose-700 dark:text-rose-300" disabled={sibuk} onClick={() => buang(hapus)}>{sibuk ? 'Menghapus…' : 'Ya, hapus'}</TombolLembut>
              <TombolLembut className="flex-1" onClick={() => setHapus(null)}>Batal</TombolLembut>
            </div>
          </div>
        )}
      </LembarBawah>
    </div>
  );
}

function LembarIzin({ jumlah, sibuk, galat, onTutup, onSetuju }: { jumlah: number; sibuk: boolean; galat: string | null; onTutup: () => void; onSetuju: () => void }) {
  const [centang, setCentang] = useState(false);
  return (
    <LembarBawah buka onTutup={onTutup} judul={jumlah > 1 ? `Tampilkan ${jumlah} foto` : 'Tampilkan foto'}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (centang) onSetuju(); }}>
        {galat && <PesanGalat pesan={galat} />}
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-bq-garis p-4 text-sm text-bq-tinta">
          <input type="checkbox" checked={centang} onChange={e => setCentang(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-bq-tombol" />
          <span>{jumlah > 1 ? 'Di semua foto ini, tidak' : 'Tidak'} ada wajah santri yang bisa dikenali, atau walinya sudah mengizinkan.</span>
        </label>
        <TombolUtama type="submit" className="w-full" disabled={!centang || sibuk}>{sibuk ? 'Menyimpan…' : 'Tampilkan di situs'}</TombolUtama>
      </form>
    </LembarBawah>
  );
}
