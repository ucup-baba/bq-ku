'use client';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CaretDown, Plus, Trash } from '@phosphor-icons/react';
import { TombolIkon, TombolLembut } from '@/components/ui/Tombol';
import { kelasField, kelasLabel } from '@/components/ui/kelas';
import { urlGambar } from '@/lib/situs/gambar';
import type { Kolom } from '@/lib/situs/formulir';
import type { Foto } from '@/lib/situs/isi';
import { KolomIsian, type PropsKolom } from './KolomIsian';

/** Kartu dengan isian lebih dari ini dilipat, supaya daftarnya tetap terlihat utuh. */
const LIPAT_BILA_LEBIH = 3;
const besar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Kunci tetap untuk tiap butir, supaya fokus dan lipatannya ikut pindah saat urutannya diubah. */
function useButir<T>(nilai: T[], onUbah: (v: T[]) => void) {
  const nomor = useRef(0), kunci = useRef<number[]>([]);
  while (kunci.current.length < nilai.length) kunci.current.push(nomor.current++);
  kunci.current.length = nilai.length;
  const pasang = (v: T[], k: number[]) => { kunci.current = k; onUbah(v); };
  return {
    kunci: kunci.current,
    ganti: (i: number, v: T) => onUbah(nilai.map((x, j) => (j === i ? v : x))),
    tambah: (v: T) => { const k = nomor.current++; pasang([...nilai, v], [...kunci.current, k]); return k; },
    hapus: (i: number) => pasang(nilai.filter((_, j) => j !== i), kunci.current.filter((_, j) => j !== i)),
    geser: (i: number, arah: -1 | 1) => {
      const v = [...nilai], k = [...kunci.current], j = i + arah;
      [v[i], v[j]] = [v[j], v[i]]; [k[i], k[j]] = [k[j], k[i]];
      pasang(v, k);
    },
  };
}

function Alat({ i, jumlah, min, sebutan, geser, hapus }: { i: number; jumlah: number; min: number; sebutan: string; geser: (i: number, a: -1 | 1) => void; hapus: (i: number) => void }) {
  return (
    <div className="flex shrink-0">
      <TombolIkon ikon={ArrowUp} label={`Naikkan ${sebutan}`} varian="polos" ukuran="sm" disabled={i === 0} onClick={() => geser(i, -1)} />
      <TombolIkon ikon={ArrowDown} label={`Turunkan ${sebutan}`} varian="polos" ukuran="sm" disabled={i === jumlah - 1} onClick={() => geser(i, 1)} />
      <TombolIkon ikon={Trash} label={`Hapus ${sebutan}`} varian="polos" ukuran="sm" disabled={jumlah <= min} onClick={() => hapus(i)} />
    </div>
  );
}

export function KolomButir({ kolom, nilai, onUbah, jalur, galat }: PropsKolom<Kolom & { jenis: 'butir' }, string[]>) {
  const b = useButir(nilai, onUbah);
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className={`${kelasLabel} mb-1.5`}>{kolom.label}</legend>
      {nilai.map((v, i) => {
        const salah = galat[`${jalur}.${i}`];
        return (
          <div key={b.kunci[i]}>
            <div className="flex items-center gap-1">
              <input className={kelasField(salah)} value={v} maxLength={kolom.maks} aria-label={`${besar(kolom.satuan)} ${i + 1}`} aria-invalid={!!salah} onChange={e => b.ganti(i, e.target.value)} />
              <Alat i={i} jumlah={nilai.length} min={kolom.min} sebutan={`${kolom.satuan} ${i + 1}`} geser={b.geser} hapus={b.hapus} />
            </div>
            {salah && <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">{salah}</p>}
          </div>
        );
      })}
      {nilai.length < kolom.banyak && <TombolLembut ikon={Plus} onClick={() => b.tambah('')}>Tambah {kolom.satuan}</TombolLembut>}
    </fieldset>
  );
}

type Baris = Record<string, unknown>;
export function KolomDaftar({ kolom, nilai, onUbah, jalur, galat }: PropsKolom<Kolom & { jenis: 'daftar' }, Baris[]>) {
  const b = useButir(nilai, onUbah), lipat = kolom.kolom.length > LIPAT_BILA_LEBIH;
  const [terbuka, setTerbuka] = useState<ReadonlySet<number>>(new Set());
  const awalan = (i: number) => (jalur ? `${jalur}.${i}` : `${i}`);
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className={`${kelasLabel} mb-1.5`}>{kolom.label}</legend>
      {galat[jalur] && <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{galat[jalur]}</p>}
      {nilai.map((v, i) => {
        const k = b.kunci[i], judul = String(v[kolom.judul] ?? '').trim() || `${besar(kolom.satuan)} ${i + 1}`, foto = v.foto as Foto | null | undefined;
        const buka = !lipat || terbuka.has(k) || Object.keys(galat).some(g => g.startsWith(`${awalan(i)}.`));
        return (
          <div key={k} className="rounded-2xl border border-bq-garis">
            <div className="flex items-center gap-2 py-1.5 pl-3 pr-1.5">
              {lipat ? (
                <button type="button" aria-expanded={buka} onClick={() => setTerbuka(t => { const n = new Set(t); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-left text-sm font-bold text-bq-tinta focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
                  <CaretDown size={16} weight="bold" aria-hidden="true" className={`shrink-0 transition-transform ${buka ? '' : '-rotate-90'}`} />
                  {foto && <img src={urlGambar(foto.path, 640)} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />}
                  <span className="truncate">{judul}</span>
                </button>
              ) : <p className="min-w-0 flex-1 truncate text-sm font-bold text-bq-tinta">{judul}</p>}
              <Alat i={i} jumlah={nilai.length} min={kolom.min} sebutan={judul} geser={b.geser} hapus={b.hapus} />
            </div>
            {/* Tetap terpasang saat dilipat, supaya foto yang sedang diunggah tidak hilang. */}
            <div hidden={!buka} className="space-y-4 border-t border-bq-garis p-3 md:p-4">
              {kolom.kolom.map(x => <KolomIsian key={x.nama} kolom={x} nilai={v[x.nama]} onUbah={n => b.ganti(i, { ...v, [x.nama]: n })} jalur={`${awalan(i)}.${x.nama}`} galat={galat} />)}
            </div>
          </div>
        );
      })}
      {nilai.length < kolom.banyak && <TombolLembut ikon={Plus} onClick={() => { const k = b.tambah({ ...kolom.kosong }); setTerbuka(t => new Set(t).add(k)); }}>Tambah {kolom.satuan}</TombolLembut>}
    </fieldset>
  );
}
