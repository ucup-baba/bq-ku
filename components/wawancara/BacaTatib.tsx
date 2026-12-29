'use client';
import { useId } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import type { ButirTatib, JawabanTatib, PilihanTatib } from '@/lib/wawancara/tatib';

const PILIHAN: { nilai: PilihanTatib; label: string }[] = [{ nilai: 'SETUJU', label: 'Paham dan setuju' }, { nilai: 'TANYA', label: 'Mau tanya dulu' }];

/** Isi satu kelompok aturan: yang terpenting dulu, teks lengkapnya dibuka bila perlu. */
export function IsiButir({ butir }: { butir: ButirTatib }) {
  return (
    <>
      <ul className="mt-2 space-y-1.5">
        {butir.inti.map((t, i) => <li key={i} className="relative pl-4 before:absolute before:left-0 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-bq-hijau">{t}</li>)}
      </ul>
      {butir.lengkap.length > 0 && (
        <details className="group mt-2">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-bold text-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru [&::-webkit-details-marker]:hidden">
            Teks lengkap{butir.pasal ? `, ${butir.pasal}` : ''}
            <CaretDown size={16} weight="bold" aria-hidden="true" className="transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-1 rounded-xl bg-bq-bg p-4 text-sm leading-relaxed">
            {butir.lengkap.map((t, i) => <p key={i} className={`whitespace-pre-wrap break-words ${/^Pasal \d+/.test(t) ? 'pt-3 font-bold first:pt-0' : ''}`}>{t}</p>)}
          </div>
        </details>
      )}
    </>
  );
}

function Butir({ b, nilai, galat, onUbah }: { b: ButirTatib; nilai?: PilihanTatib; galat?: string; onUbah: (v: PilihanTatib) => void }) {
  const id = useId();
  return (
    <li className="py-6 first:pt-0">
      <h3 id={id} className="text-lg font-extrabold leading-snug">{b.judul}</h3>
      <IsiButir butir={b} />
      <div role="radiogroup" aria-labelledby={id} aria-describedby={galat ? `${id}-galat` : undefined} className="mt-3 grid grid-cols-2 gap-2">
        {PILIHAN.map(p => (
          <label key={p.nilai} className={`tekan flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border px-3 py-2 text-center font-bold leading-snug transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru ${
            nilai === p.nilai
              ? p.nilai === 'SETUJU' ? 'border-bq-hijau bg-emerald-50 ring-1 ring-bq-hijau dark:bg-emerald-950/40' : 'border-bq-jingga bg-orange-50 ring-1 ring-bq-jingga dark:bg-orange-950/40'
              : `${galat ? 'border-rose-400' : 'border-bq-garis'} bg-bq-surface hover:border-bq-hijau/60`}`}>
            <input type="radio" name={`tatib:${b.id}`} value={p.nilai} checked={nilai === p.nilai} onChange={() => onUbah(p.nilai)} className="sr-only" />
            {p.label}
          </label>
        ))}
      </div>
      {galat && <p id={`${id}-galat`} role="alert" className="mt-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>}
    </li>
  );
}

/** Aturan yang tidak ditanyakan sekarang: cukup judulnya, isinya dibuka bila perlu. */
export function AturanLain({ butir }: { butir: ButirTatib[] }) {
  return (
    <ul className="divide-y divide-bq-garis">
      {butir.map(b => (
        <li key={b.id}>
          <details className="group/lain py-1">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru [&::-webkit-details-marker]:hidden">
              {b.judul}
              <CaretDown size={16} weight="bold" aria-hidden="true" className="shrink-0 text-bq-redup transition-transform group-open/lain:rotate-180" />
            </summary>
            <div className="pb-3"><IsiButir butir={b} /></div>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function BacaTatib({ butir, nilai, galat, onUbah }: {
  butir: ButirTatib[]; nilai: JawabanTatib; galat: Record<string, string>; onUbah: (id: string, v: PilihanTatib) => void;
}) {
  return (
    <ol className="divide-y divide-bq-garis">
      {butir.map(b => <Butir key={b.id} b={b} nilai={nilai[b.id]} galat={galat[`tatib:${b.id}`]} onUbah={v => onUbah(b.id, v)} />)}
    </ol>
  );
}
