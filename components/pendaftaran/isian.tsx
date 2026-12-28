'use client';
import { useId } from 'react';
import { twMerge } from 'tailwind-merge';
import { kelasField } from '@/components/ui/kelas';
import { PilihTanggal } from '@/components/ui/PilihTanggal';

type Dasar = { nama: string; label: string; galat?: string; petunjuk?: string; opsional?: boolean; className?: string; /** Label sebesar teks biasa, untuk pertanyaan utuh. */ besar?: boolean };

function Kepala({ id, label, opsional, besar }: { id?: string; label: string; opsional?: boolean; besar?: boolean }) {
  const kelas = `font-bold text-bq-tinta ${besar ? 'text-base leading-snug' : 'text-sm'}`;
  const isi = <>{label}{opsional && <span className="font-normal text-bq-redup"> (boleh kosong)</span>}</>;
  return id
    ? <label htmlFor={id} className={`block ${kelas}`}>{isi}</label>
    : <legend className={kelas}>{isi}</legend>;
}

function Kaki({ id, galat, petunjuk }: { id: string; galat?: string; petunjuk?: string }) {
  if (galat) return <p id={id} role="alert" className="mt-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>;
  return petunjuk ? <p id={id} className="mt-1.5 text-sm text-bq-redup">{petunjuk}</p> : null;
}

/** Isian teks satu baris (atau beberapa baris bila `baris` diisi). */
export function Isian({ nama, label, galat, petunjuk, opsional, besar, className, nilai, onUbah, baris, ...rest }: Dasar & {
  nilai: string; onUbah: (v: string) => void; baris?: number;
} & Pick<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'autoComplete' | 'placeholder' | 'maxLength' | 'max' | 'onBlur'>) {
  const id = useId();
  const umum = {
    id, name: nama, value: nilai, 'aria-invalid': !!galat || undefined, 'aria-describedby': galat || petunjuk ? `${id}-ket` : undefined,
    className: twMerge(kelasField(galat), 'mt-1.5 md:text-base'),
  };
  return (
    <div className={className}>
      <Kepala id={id} label={label} opsional={opsional} besar={besar} />
      {baris
        ? <textarea {...umum} rows={baris} maxLength={500} placeholder={rest.placeholder} autoComplete={rest.autoComplete} onChange={e => onUbah(e.target.value)} />
        : <input {...umum} {...rest} onChange={e => onUbah(e.target.value)} />}
      <Kaki id={`${id}-ket`} galat={galat} petunjuk={petunjuk} />
    </div>
  );
}

/** Pilihan tunggal berbentuk kotak besar: semua pilihan terlihat, mudah diketuk. */
export function Pilihan({ nama, label, galat, petunjuk, opsional, besar, className, nilai, onUbah, opsi, kolom = 'grid-cols-2' }: Dasar & {
  nilai: string; onUbah: (v: string) => void; opsi: { nilai: string; label: string; ket?: string }[]; kolom?: string;
}) {
  const id = useId();
  return (
    <fieldset className={twMerge('min-w-0', className)} aria-describedby={galat || petunjuk ? `${id}-ket` : undefined}>
      <Kepala label={label} opsional={opsional} besar={besar} />
      <div className={`mt-1.5 grid gap-2 ${kolom}`}>
        {opsi.map(o => (
          <label key={o.nilai} className={`tekan flex min-h-12 cursor-pointer flex-col justify-center rounded-2xl border px-4 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru ${
            nilai === o.nilai ? 'border-bq-hijau bg-emerald-50 ring-1 ring-bq-hijau dark:bg-emerald-950/40' : `${galat ? 'border-rose-400' : 'border-bq-garis'} bg-bq-surface hover:border-bq-hijau/60`}`}>
            <input type="radio" name={nama} value={o.nilai} checked={nilai === o.nilai} onChange={() => onUbah(o.nilai)} className="sr-only" />
            <span className="text-base font-bold leading-snug">{o.label}</span>
            {o.ket && <span className="text-sm text-bq-redup">{o.ket}</span>}
          </label>
        ))}
      </div>
      <Kaki id={`${id}-ket`} galat={galat} petunjuk={petunjuk} />
    </fieldset>
  );
}

/** Pilihan ganda dengan kotak centang; semua pilihan terlihat. Pilihan TIDAK_ADA tidak bisa digabung dengan yang lain. */
export function PilihanBanyak({ nama, label, galat, petunjuk, opsional, besar, className, nilai, onUbah, opsi, kolom = 'grid-cols-2' }: Dasar & {
  nilai: string[]; onUbah: (v: string[]) => void; opsi: { nilai: string; label: string }[]; kolom?: string;
}) {
  const id = useId();
  return (
    <fieldset className={twMerge('min-w-0', className)} aria-describedby={galat || petunjuk ? `${id}-ket` : undefined}>
      <Kepala label={label} opsional={opsional} besar={besar} />
      <div className={`mt-1.5 grid gap-2 ${kolom}`}>
        {opsi.map(o => {
          const aktif = nilai.includes(o.nilai);
          return (
            <label key={o.nilai} className={`tekan flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru ${
              aktif ? 'border-bq-hijau bg-emerald-50 ring-1 ring-bq-hijau dark:bg-emerald-950/40' : `${galat ? 'border-rose-400' : 'border-bq-garis'} bg-bq-surface hover:border-bq-hijau/60`}`}>
              <input type="checkbox" name={nama} value={o.nilai} checked={aktif} onChange={e => onUbah(!e.target.checked ? nilai.filter(n => n !== o.nilai)
                : o.nilai === 'TIDAK_ADA' ? [o.nilai] : [...nilai.filter(n => n !== 'TIDAK_ADA'), o.nilai])}
                className="h-5 w-5 shrink-0 accent-bq-tombol" />
              <span className="min-w-0 text-base font-bold leading-snug">{o.label}</span>
            </label>
          );
        })}
      </div>
      <Kaki id={`${id}-ket`} galat={galat} petunjuk={petunjuk} />
    </fieldset>
  );
}

/** Tanggal lewat tiga pilihan: tanggal, bulan, tahun. */
export function IsianTanggal({ nama, label, galat, petunjuk, opsional, className, nilai, onUbah }: Dasar & { nilai: string; onUbah: (v: string) => void }) {
  const id = useId();
  return (
    <fieldset className={className}>
      <Kepala label={label} opsional={opsional} />
      <PilihTanggal nama={nama} label={label} nilai={nilai} onUbah={onUbah} galat={!!galat} idKeterangan={galat || petunjuk ? `${id}-ket` : undefined} className="mt-1.5" kelasIsian="md:text-base" />
      <Kaki id={`${id}-ket`} galat={galat} petunjuk={petunjuk} />
    </fieldset>
  );
}
