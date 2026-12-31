'use client';
import { useId, useState } from 'react';
import { CheckCircle } from '@phosphor-icons/react';
import { twMerge } from 'tailwind-merge';
import { kelasInput } from '@/components/ui/kelas';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { kurangNilai, PENILAIAN, perluAlasan, type IsiNilai, type KunciNilai, type Nilai, type SoalNilai } from '@/lib/wawancara/nilai';
import { TandaSimpan } from './KartuTanya';
import type { StatusSimpan } from './useCatat';

const titik = (n: number | null | undefined) => (n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');

function Soal({ s, isi, terkunci, onUbah, status, onUlang }: {
  s: SoalNilai; isi?: IsiNilai; terkunci: boolean; onUbah: (i: IsiNilai, mengetik: boolean) => void; status?: StatusSimpan; onUlang: () => void;
}) {
  const id = useId();
  return (
    <fieldset className="min-w-0 py-6 first:pt-1">
      <legend className="float-left w-full text-lg font-extrabold">{s.judul}</legend>
      <div className="clear-both">
        {s.bantu && <p className="text-sm text-bq-redup">{s.bantu}</p>}
        <div className="grid gap-2 pt-3 sm:grid-cols-2">
          {s.opsi.map(o => {
            const aktif = isi?.pilihan === o.nilai;
            return (
              <label key={o.nilai} className={twMerge('tekan flex min-h-12 flex-col justify-center rounded-2xl border px-4 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru',
                terkunci ? 'cursor-default' : 'cursor-pointer hover:border-bq-hijau/60', aktif ? 'border-bq-hijau bg-emerald-50 ring-1 ring-bq-hijau dark:bg-emerald-950/40' : 'border-bq-garis')}>
                <input type="radio" name={`${id}-n`} checked={aktif} disabled={terkunci} className="sr-only" onChange={() => onUbah({ ...isi, pilihan: o.nilai }, false)} />
                <span className="font-bold">{o.label}</span>
                {o.ket && <span className="text-sm text-bq-redup">{o.ket}</span>}
              </label>
            );
          })}
        </div>
        {isi?.pilihan && (
          <div className="mt-3 space-y-3">
            {s.kunci === 'ekonomi' && isi.pilihan === 'SUBSIDI_SEBAGIAN' && (
              <div>
                <label htmlFor={`${id}-r`} className="block text-sm font-bold">Sanggup dibayar keluarga per bulan (rupiah)</label>
                <input id={`${id}-r`} inputMode="numeric" autoComplete="off" placeholder="300.000" readOnly={terkunci} value={titik(isi.rupiah)}
                  onChange={e => onUbah({ ...isi, rupiah: Number(e.target.value.replace(/\D/g, '').slice(0, 8)) || null }, true)} className={twMerge(kelasInput, 'mt-1 sm:max-w-60')} />
              </div>
            )}
            <div>
              <label htmlFor={`${id}-a`} className="text-sm font-bold">Alasannya, satu kalimat{!perluAlasan(s.kunci, isi.pilihan) && <span className="font-normal text-bq-redup"> (boleh kosong)</span>}</label>
              <textarea id={`${id}-a`} rows={2} maxLength={1000} readOnly={terkunci} value={isi.alasan ?? ''} onChange={e => onUbah({ ...isi, alasan: e.target.value }, true)} className={twMerge(kelasInput, 'mt-1')} />
            </div>
          </div>
        )}
        <TandaSimpan status={status} onUlang={onUlang} />
      </div>
    </fieldset>
  );
}

/** Kesimpulan pengurus dan petugas per bagian, saran pengurus, lalu tombol selesai. */
export function HasilWawancara({ nilai, belumDitanya, terkunci, status, onUbah, onUlang, onTutup }: {
  nilai: Nilai; belumDitanya: number; terkunci: boolean; status: Record<string, StatusSimpan>;
  onUbah: (k: KunciNilai, i: IsiNilai, mengetik: boolean) => void; onUlang: (k: KunciNilai) => void; onTutup: (selesai: boolean) => Promise<string | null>;
}) {
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const tutup = async (selesai: boolean) => {
    if (sibuk) return;
    const kurang = selesai ? kurangNilai(nilai) : [];
    if (kurang.length) { setGalat(`${kurang.join('. ')}.`); return; }
    setSibuk(true); setGalat(await onTutup(selesai)); setSibuk(false);
  };
  return (
    <div>
      <div className="divide-y divide-bq-garis">
        {PENILAIAN.map(s => <Soal key={s.kunci} s={s} isi={nilai[s.kunci]} terkunci={terkunci} status={status[`nilai:${s.kunci}`]} onUlang={() => onUlang(s.kunci)}
          onUbah={(i, k) => { setGalat(null); onUbah(s.kunci, i, k); }} />)}
      </div>
      <div className="space-y-3 border-t border-bq-garis pt-5">
        {galat && <PesanGalat pesan={galat} />}
        {terkunci ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 font-bold"><CheckCircle size={22} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Wawancara selesai</p>
            <TombolLembut aria-disabled={sibuk} onClick={() => tutup(false)}>{sibuk ? 'Membuka…' : 'Buka lagi'}</TombolLembut>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-bq-redup">{belumDitanya ? `${belumDitanya} pertanyaan belum ditandai. Tetap boleh diselesaikan.` : 'Semua pertanyaan sudah ditandai.'}</p>
            <TombolUtama aria-disabled={sibuk} onClick={() => tutup(true)}>{sibuk ? 'Menyimpan…' : 'Tandai selesai'}</TombolUtama>
          </div>
        )}
      </div>
    </div>
  );
}
