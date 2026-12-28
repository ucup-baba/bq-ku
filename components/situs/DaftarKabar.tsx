'use client';
import { useState } from 'react';
import { MagnifyingGlass, Newspaper, Plus } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TautanUtama } from '@/components/ui/Tombol';
import { kelasInput } from '@/components/ui/kelas';
import { statusTayang, type StatusTayang } from '@/lib/situs/kabar';
import { BarisKabar } from './BarisKabar';
import { useKabar } from './useKabar';

type Saring = 'SEMUA' | StatusTayang;
const NAMA: Record<Saring, string> = { SEMUA: 'Semua', TAYANG: 'Tayang', TERJADWAL: 'Terjadwal', DRAF: 'Draf' };

export function DaftarKabar({ alamatSitus }: { alamatSitus: string | null }) {
  const { kabar, galat } = useKabar();
  const [saring, setSaring] = useState<Saring>('SEMUA');
  const [cari, setCari] = useState('');
  const jumlah = (s: Saring) => (kabar ?? []).filter(k => s === 'SEMUA' || statusTayang(k) === s).length;
  const kata = cari.trim().toLowerCase();
  const tampil = (kabar ?? []).filter(k => (saring === 'SEMUA' || statusTayang(k) === saring) && k.judul.toLowerCase().includes(kata));
  const kosong = kabar?.length === 0;
  return (
    <div className="space-y-4">
      <KepalaHalaman judul="Kabar" sub="Cerita, kegiatan, kajian, dan pengumuman di website" aksi={<TautanUtama href="/situs/kabar/baru" ikon={Plus}>Tulis kabar</TautanUtama>} />
      {galat && <PesanGalat pesan={galat} />}
      {kosong && <KeadaanKosong ikon={Newspaper} warna="merah" judul="Belum ada kabar">Kabar pertama bisa dari kegiatan pekan ini: satu foto dan beberapa kalimat sudah cukup.</KeadaanKosong>}
      {kabar && !kosong && (
        <div className="flex flex-wrap items-center gap-3">
          <ChipPilihan label="Saring kabar" nilai={saring} onPilih={setSaring}
            opsi={(['SEMUA', 'TAYANG', 'TERJADWAL', 'DRAF'] as const).filter(s => s !== 'TERJADWAL' || jumlah(s) > 0).map(s => ({ value: s, label: NAMA[s], jumlah: jumlah(s) }))} />
          <label className="relative min-w-52 flex-1">
            <MagnifyingGlass size={18} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-bq-redup" />
            <input className={`${kelasInput} pl-11`} type="search" aria-label="Cari judul kabar" placeholder="Cari judul" value={cari} onChange={e => setCari(e.target.value)} />
          </label>
        </div>
      )}
      {!kabar && !galat && <div aria-hidden="true" className="space-y-2">{[0, 1, 2].map(i => <div key={i} className="h-20 animate-pulse rounded-kartu bg-slate-200/60 motion-reduce:animate-none dark:bg-slate-800/60" />)}</div>}
      {kabar && !kosong && tampil.length === 0 && <p className="py-6 text-center text-sm text-bq-redup">{kata ? `Tidak ada judul yang cocok dengan “${cari.trim()}”.` : 'Tidak ada kabar di sini.'}</p>}
      <ul className="space-y-2" data-audit-daftar>{tampil.map(k => <BarisKabar key={k.id} kabar={k} alamatSitus={alamatSitus} />)}</ul>
    </div>
  );
}
