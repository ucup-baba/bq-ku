'use client';
import { useCallback, useId, useRef, useState } from 'react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { kelasField, kelasLabel } from '@/components/ui/kelas';
import { angkaDari, berempat, nomorWa } from '@/lib/situs/donasi';
import { NAMA_WARNA, type Kolom } from '@/lib/situs/formulir';
import type { Bingkai, Foto, PilihanDonasi } from '@/lib/situs/isi';
import { nomorTampil } from '@/lib/situs/kontak';
import { WARNA_NOMINAL } from '@/lib/validation/situs';
import { KolomFoto } from '../KolomFoto';
import { KolomButir, KolomDaftar } from './KolomDaftar';
import { KolomFilm } from './KolomFilm';

export type PropsKolom<K = Kolom, V = unknown> = {
  kolom: K; nilai: V; onUbah: (v: V) => void;
  /** Alamat isian ini di pesan galat, misalnya `lingkaran.0.judul`. */
  jalur: string; galat: Record<string, string>;
};
type Kotak = { nilai: string; onUbah: (v: string) => void };

/** Yang diketik tetap apa adanya; yang disimpan sudah berbentuk 62… bila nomornya benar. */
function useWa(nilai: string, onUbah: (v: string) => void): Kotak {
  const [teks, setTeks] = useState(() => nomorTampil(nilai));
  return { nilai: teks, onUbah: v => { setTeks(v); onUbah(nomorWa(v) ?? v.trim()); } };
}

function KotakTeks({ kolom, nilai, onUbah, galat, bantuan }: { kolom: Kolom; galat?: string; bantuan?: string } & Kotak) {
  const id = useId(), panjang = kolom.jenis === 'panjang', maks = 'maks' in kolom ? kolom.maks : undefined;
  const angka = kolom.jenis === 'angka' || kolom.jenis === 'rupiah' || kolom.jenis === 'nomor';
  const umum = {
    id, value: nilai, maxLength: maks, className: kelasField(galat), 'aria-invalid': !!galat, 'aria-describedby': `${id}-ket`, placeholder: 'contoh' in kolom ? kolom.contoh : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onUbah(e.target.value),
  };
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={kelasLabel}>{kolom.label}</label>
      {panjang ? <textarea {...umum} rows={maks! > 1000 ? 12 : maks! > 200 ? 4 : 2} /> : <input {...umum} autoComplete="off" inputMode={angka ? 'numeric' : kolom.jenis === 'wa' ? 'tel' : kolom.jenis === 'tautan' ? 'url' : undefined} />}
      <p id={`${id}-ket`} className={`text-xs ${galat ? 'font-semibold text-rose-600 dark:text-rose-300' : 'text-bq-redup'}`}>{galat ?? bantuan ?? kolom.bantuan}</p>
    </div>
  );
}
const KotakWa = ({ kolom, nilai, onUbah, galat }: { kolom: Kolom; galat?: string } & Kotak) => <KotakTeks kolom={kolom} galat={galat} {...useWa(nilai, onUbah)} />;

/** Satu isian sesuai jenisnya. Nilainya diperiksa ulang oleh skema, jadi di sini cukup dianggap bentuknya benar. */
export function KolomIsian({ kolom, nilai, onUbah: ubah, jalur, galat }: PropsKolom) {
  const salah = galat[jalur];
  // Unggahan selesai belakangan: yang dipanggil selalu versi terakhir, supaya isian lain yang sempat diubah tidak tertimpa.
  const kini = useRef(ubah);
  kini.current = ubah;
  const onUbah = useCallback((v: unknown) => kini.current(v), []);
  switch (kolom.jenis) {
    case 'foto': return <KolomFoto label={kolom.label} bantuan={kolom.bantuan} untuk={kolom.untuk ?? 'halaman'} tanpaTitik={!!kolom.untuk} nilai={nilai as Foto | null} onUbah={onUbah} />;
    case 'film': return <KolomFilm label={kolom.label} bantuan={kolom.bantuan} nilai={nilai as Bingkai | null} onUbah={onUbah} />;
    case 'butir': return <KolomButir kolom={kolom} nilai={nilai as string[]} onUbah={onUbah as (v: string[]) => void} jalur={jalur} galat={galat} />;
    case 'daftar': return <KolomDaftar kolom={kolom} nilai={nilai as Record<string, unknown>[]} onUbah={onUbah as (v: Record<string, unknown>[]) => void} jalur={jalur} galat={galat} />;
    case 'warna': return (
      <div className="space-y-1.5"><p className={kelasLabel}>{kolom.label}</p>
        <ChipPilihan label={kolom.label} nilai={nilai as PilihanDonasi['warna']} onPilih={onUbah} opsi={WARNA_NOMINAL.map(w => ({ value: w, label: NAMA_WARNA[w] }))} /></div>
    );
    case 'angka': case 'rupiah': {
      const n = nilai as number | null;
      return <KotakTeks kolom={kolom} galat={salah} nilai={n === null ? '' : kolom.jenis === 'rupiah' ? `Rp${n.toLocaleString('id-ID')}` : String(n)} onUbah={v => onUbah(angkaDari(v))} />;
    }
    case 'nomor': return <KotakTeks kolom={kolom} galat={salah} nilai={berempat(String(nilai))} onUbah={v => onUbah(v.replace(/\D/g, '').slice(0, 20))} />;
    case 'wa': return <KotakWa kolom={kolom} galat={salah} nilai={nilai as string} onUbah={onUbah} />;
    default: return <KotakTeks kolom={kolom} galat={salah} nilai={nilai as string} onUbah={onUbah} />;
  }
}
