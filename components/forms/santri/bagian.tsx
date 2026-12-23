'use client';
import { useId } from 'react';
import { Sparkle, type Icon } from '@phosphor-icons/react';
import { kelasField } from '@/components/ui/kelas';
import { kelasKartu } from '@/components/ui/Kartu';

/** Satu kartu isian dalam formulir santri. */
export function BagianForm({ ikon: Ikon, judul, sub, children }: { ikon: Icon; judul: string; sub?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={kelasKartu('biasa', 'space-y-4 p-4 md:p-6')}>
      <header>
        <h3 id={id} className="flex items-center gap-2 text-base font-extrabold text-bq-tinta">
          <Ikon size={20} weight="duotone" className="shrink-0 text-bq-hijau" aria-hidden="true" /> {judul}
        </h3>
        {sub && <p className="mt-0.5 text-sm text-bq-redup">{sub}</p>}
      </header>
      {children}
    </section>
  );
}

type SifatIsian = { id: string; className: string; 'aria-invalid'?: true; 'aria-describedby'?: string };

/** Nama isian, tanda "dari berkas" (hasil pindai), petunjuk, dan galatnya. */
export function Kolom({ label, wajib, dariBerkas, petunjuk, galat, kanan, grup, className, children }: {
  label: string; wajib?: boolean; dariBerkas?: boolean; petunjuk?: string; galat?: string; kanan?: React.ReactNode;
  /** Isian berupa beberapa tombol atau pilihan: namanya bukan <label> milik satu isian. */
  grup?: boolean; className?: string; children: (sifat: SifatIsian) => React.ReactNode;
}) {
  const id = useId();
  const ket = galat || petunjuk ? `${id}-ket` : undefined;
  const nama = <>{label}{wajib && <span className="text-rose-600 dark:text-rose-400"> *</span>}</>;
  const kelasNama = 'text-sm font-semibold text-bq-tinta';
  return (
    <div className={className}>
      <div className="mb-1.5 flex min-h-5 flex-wrap items-center justify-between gap-x-2">
        {grup ? <span id={`${id}-nama`} className={kelasNama}>{nama}</span> : <label htmlFor={id} className={kelasNama}>{nama}</label>}
        {dariBerkas && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            <Sparkle size={11} weight="fill" aria-hidden="true" /> Dari berkas
          </span>
        )}
        {kanan}
      </div>
      {children({ id, className: kelasField(galat), ...(galat ? { 'aria-invalid': true as const } : {}), ...(ket ? { 'aria-describedby': ket } : {}) })}
      {galat ? <p id={ket} role="alert" className="mt-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>
        : petunjuk ? <p id={ket} className="mt-1.5 text-xs text-bq-redup">{petunjuk}</p> : null}
    </div>
  );
}

/** Tombol pilihan tunggal berisi nama dan keterangan singkat. */
export function TombolPilih({ aktif, label, ket, onPilih }: { aktif: boolean; label: string; ket?: string; onPilih: () => void }) {
  return (
    <button type="button" aria-pressed={aktif} onClick={onPilih}
      className={`tekan flex min-h-11 flex-col justify-center rounded-2xl border px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru ${
        aktif ? 'border-bq-hijau bg-emerald-50 ring-1 ring-bq-hijau dark:bg-emerald-950/40' : 'border-bq-garis bg-bq-surface hover:border-bq-hijau/60'}`}>
      <span className="text-sm font-bold text-bq-tinta">{label}</span>
      {ket && <span className="text-xs leading-snug text-bq-redup">{ket}</span>}
    </button>
  );
}
