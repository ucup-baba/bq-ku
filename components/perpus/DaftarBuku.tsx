'use client';
import { useEffect, useRef, useState } from 'react';
import { Books, Eye, EyeSlash, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import type { Buku } from '@/lib/perpus/tipe';
import { LABEL_ASAL } from '@/lib/perpus/tipe';
import { genreDari, LABEL_GENRE } from '@/lib/perpus/ddc';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { Kartu } from '@/components/ui/Kartu';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { TombolIkon, TombolUtama } from '@/components/ui/Tombol';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasInput } from '@/components/ui/kelas';
import { FormBuku } from './FormBuku';
import { UnggahSampul } from './UnggahSampul';

export function DaftarBuku() {
  const [q, setQ] = useState('');
  const [buku, setBuku] = useState<Buku[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [tambah, setTambah] = useState(false);
  const permintaan = useRef(0);

  useEffect(() => {
    const t = setTimeout(async () => {
      const id = ++permintaan.current;
      const res = await fetch(`/api/perpus/buku?q=${encodeURIComponent(q)}`);
      const d = await res.json();
      if (id !== permintaan.current) return;
      if (!res.ok) { setGalat(d.error || 'Gagal memuat buku'); return; }
      setBuku(d.data);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const ubahTampil = async (b: Buku, aktif: boolean) => {
    if (!aktif && !confirm(`Sembunyikan "${b.judul}" dari katalog?`)) return;
    setGalat(null);
    const res = await fetch(`/api/perpus/buku/${b.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aktif }) });
    if (res.ok) setBuku(prev => prev?.map(x => (x.id === b.id ? { ...x, aktif } : x)) ?? null);
    else setGalat(aktif ? 'Buku gagal ditampilkan. Coba lagi.' : 'Buku gagal disembunyikan. Coba lagi.');
  };

  return (
    <div className="space-y-4">
      <KepalaHalaman judul="Buku" sub={buku ? `${buku.length} judul` : undefined} subTampilDiHp aksi={<TombolUtama ikon={Plus} onClick={() => setTambah(true)}>Tambah</TombolUtama>} />
      <label className="relative block">
        <MagnifyingGlass size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-bq-redup" aria-hidden />
        <input className={`${kelasInput} pl-11`} placeholder="Cari judul, penulis, atau kode" aria-label="Cari judul, penulis, atau nomor panggil" value={q} onChange={e => setQ(e.target.value)} />
      </label>
      {galat && <PesanGalat pesan={galat} />}
      {buku?.length === 0 && (
        <KeadaanKosong ikon={Books} warna="jingga" judul={q.trim() ? `Tidak ada buku yang cocok dengan "${q.trim()}".` : 'Belum ada buku.'}>
          {q.trim() ? 'Periksa ejaannya, atau cari dengan nama penulis.' : 'Tekan Tambah untuk mencatat buku pertama.'}
        </KeadaanKosong>
      )}
      <ul className="space-y-2">
        {buku?.map(b => (
          <li key={b.id}>
            <Kartu className="flex items-start gap-3 p-3">
              <UnggahSampul buku={b} onGalat={setGalat} onSimpan={baru => setBuku(prev => prev?.map(x => (x.id === baru.id ? baru : x)) ?? null)} />
              <div className={`min-w-0 flex-1 ${b.aktif ? '' : 'opacity-60'}`}>
                <p className="line-clamp-2 text-sm font-bold leading-snug text-bq-tinta">{b.judul}</p>
                <p className="truncate text-xs text-bq-redup">{b.penulis || 'Penulis belum diisi'}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-bq-redup">
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-bq-tinta dark:bg-slate-800">{b.nomorPanggil}</span>
                  <span>{LABEL_GENRE[genreDari(b.kelasDdc)].id}</span>
                  {b.asal !== 'koleksi_awal' && <span>{LABEL_ASAL[b.asal]}</span>}
                  {b.eksemplar > 1 && <span>{b.eksemplar} eksemplar</span>}
                  {b.statusKode === 'perlu_audit' && <span className="font-bold text-bq-jingga">Kode perlu audit</span>}
                  {!b.aktif && <span className="font-bold text-bq-tinta">Tersembunyi dari katalog</span>}
                </p>
              </div>
              <TombolIkon varian="polos" ikon={b.aktif ? EyeSlash : Eye} label={`${b.aktif ? 'Sembunyikan' : 'Tampilkan'} ${b.judul}`} onClick={() => ubahTampil(b, !b.aktif)} className="-mr-1 -mt-1" />
            </Kartu>
          </li>
        ))}
      </ul>
      <LembarBawah buka={tambah} onTutup={() => setTambah(false)} judul="Tambah buku">
        <FormBuku onSimpan={b => { setTambah(false); setBuku(prev => [b, ...(prev ?? [])]); }} />
      </LembarBawah>
    </div>
  );
}
