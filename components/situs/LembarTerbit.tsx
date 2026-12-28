'use client';
import { useState } from 'react';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolUtama } from '@/components/ui/Tombol';
import { kelasInput, kelasLabel } from '@/components/ui/kelas';
import { tanggalIsian, tanggalKabar } from '@/lib/situs/kabar';

type Izin = 'TIDAK_ADA' | 'SETUJU';
export type JawabanTerbit = { izinSantri: Izin; tanggal: string };

const PILIHAN: { nilai: Izin; judul: string }[] = [
  { nilai: 'TIDAK_ADA', judul: 'Tidak ada' },
  { nilai: 'SETUJU', judul: 'Ada, dan walinya sudah setuju' },
];

/** Satu pertanyaan sebelum terbit: nama dan wajah santri hanya tampil bila walinya sudah setuju. */
export function LembarTerbit({ awal, sibuk, galat, onTutup, onTerbit }: {
  awal: { izinSantri: Izin | null; terbitPada: string | null }; sibuk: boolean; galat: string | null; onTutup: () => void; onTerbit: (j: JawabanTerbit) => void;
}) {
  const hariIni = tanggalIsian(new Date());
  const [izin, setIzin] = useState<Izin | null>(awal.izinSantri);
  const [tanggal, setTanggal] = useState(awal.terbitPada ? tanggalIsian(awal.terbitPada) : hariIni);
  const nanti = tanggal > hariIni;
  return (
    <LembarBawah buka onTutup={onTutup} judul="Terbitkan kabar">
      <form className="space-y-5" onSubmit={e => { e.preventDefault(); if (izin) onTerbit({ izinSantri: izin, tanggal }); }}>
        {galat && <PesanGalat pesan={galat} />}
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-bold text-bq-tinta">Ada nama atau wajah santri di kabar ini?</legend>
          {PILIHAN.map(p => (
            <label key={p.nilai} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 text-sm font-semibold text-bq-tinta has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru ${izin === p.nilai ? 'border-bq-hijau bg-emerald-50 dark:bg-emerald-900/20' : 'border-bq-garis'}`}>
              <input type="radio" name="izin" value={p.nilai} required checked={izin === p.nilai} onChange={() => setIzin(p.nilai)} className="h-4 w-4 accent-bq-tombol" />
              {p.judul}
            </label>
          ))}
          <p className="text-xs text-bq-redup">Walinya belum ditanya? Simpan dulu sebagai draf.</p>
        </fieldset>
        <label className="block space-y-1.5">
          <span className={kelasLabel}>Tanggal kabar</span>
          <input type="date" required className={kelasInput} value={tanggal} onChange={e => setTanggal(e.target.value)} />
          {nanti && <span className="block text-xs text-bq-redup">Baru tampil di situs pada {tanggalKabar(`${tanggal}T00:00:00+07:00`)}.</span>}
        </label>
        <TombolUtama type="submit" className="w-full" disabled={sibuk || !izin || !tanggal}>{sibuk ? 'Menerbitkan…' : nanti ? 'Jadwalkan' : 'Terbitkan'}</TombolUtama>
      </form>
    </LembarBawah>
  );
}
