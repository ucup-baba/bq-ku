'use client';
import { useId } from 'react';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { twMerge } from 'tailwind-merge';
import { kelasInput } from '@/components/ui/kelas';
import type { IsiCatatan, StatusCatatan } from '@/lib/wawancara/nilai';
import type { StatusSimpan } from './useCatat';

export const LABEL_BAWAAN: Record<StatusCatatan, string> = { COCOK: 'Cocok', BERUBAH: 'Berubah' };

export function TandaSimpan({ status, onUlang }: { status?: StatusSimpan; onUlang: () => void }) {
  if (!status) return null;
  if (status === 'gagal') {
    return <button type="button" onClick={onUlang} className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-rose-700 underline dark:text-rose-300"><WarningCircle size={16} weight="fill" aria-hidden="true" /> Belum tersimpan. Coba lagi</button>;
  }
  return <span className="inline-flex min-h-9 items-center gap-1 text-xs text-bq-redup">{status === 'menyimpan' ? 'Menyimpan…' : <><CheckCircle size={16} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Tersimpan</>}</span>;
}

/** Satu pertanyaan di layar petugas: jawaban keluarga, pegangan, lalu hasil tanya jawabnya. */
export function KartuTanya({ siapa, tanya, jawaban, lampiran, gali, contoh, isi, onUbah, label = LABEL_BAWAAN, langsung, hasil, terkunci, status, onUlang }: {
  siapa: string; tanya: string; jawaban: { label: string; nilai: string }[] | null; lampiran?: React.ReactNode;
  gali?: string; contoh?: string; isi: IsiCatatan; onUbah: (isi: IsiCatatan, mengetik: boolean) => void;
  label?: Record<StatusCatatan, string>; langsung?: boolean; hasil?: string[]; terkunci: boolean; status?: StatusSimpan; onUlang: () => void;
}) {
  const id = useId();
  // Tanpa jawaban keluarga tidak ada yang bisa cocok atau berubah: petugas cukup menandai sudah bertanya.
  const tanpaJawaban = !jawaban?.length;
  const pilihan: [string, string][] = hasil ? [['', 'Belum dites'], ...hasil.map((h): [string, string] => [h, h])] : tanpaJawaban && label === LABEL_BAWAAN
    ? [['', 'Belum ditanyakan'], ['COCOK', 'Sudah ditanyakan']]
    : [['', 'Belum ditanyakan'], ['COCOK', label.COCOK], ['BERUBAH', label.BERUBAH]];
  const tampilJawaban = tanpaJawaban ? !langsung && label === LABEL_BAWAAN : isi.status === 'BERUBAH' && label === LABEL_BAWAAN;
  // Kotak catatan setinggi isinya, supaya banyak pertanyaan tetap muat di layar.
  const kelasIsi = twMerge(kelasInput, 'mt-1 block [field-sizing:content]');

  return (
    <article aria-labelledby={`${id}-t`} className="py-6 first:pt-1">
      <p className="text-xs font-bold text-bq-redup">{siapa}{langsung && <span className="text-bq-jingga">, tanpa orang tua di ruangan</span>}</p>
      <h3 id={`${id}-t`} className="mt-0.5 text-base font-extrabold leading-snug">{tanya}</h3>

      {jawaban?.length ? (
        <dl className="mt-2 space-y-1.5 rounded-2xl bg-bq-bg px-4 py-3">
          {jawaban.map(j => (
            <div key={j.label || j.nilai}>{j.label && <dt className="text-xs text-bq-redup">{j.label}</dt>}<dd className="whitespace-pre-wrap break-words font-semibold">{j.nilai}</dd></div>
          ))}
        </dl>
      ) : !langsung && <p className="mt-2 text-sm text-bq-redup">Belum diisi keluarga.</p>}
      {lampiran}

      {gali && <p className="mt-3 text-sm">{gali}</p>}
      {contoh && <p className="mt-1 text-sm text-bq-redup">“{contoh}”</p>}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <div role="radiogroup" aria-label={`Hasil: ${tanya}`} className="flex flex-wrap gap-2">
          {pilihan.map(([v, teks]) => {
            const aktif = (hasil ? isi.jawaban ?? '' : isi.status ?? '') === v;
            return (
              <label key={v} className={twMerge('tekan inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru',
                terkunci ? 'cursor-default' : 'cursor-pointer hover:border-bq-biru', aktif
                  ? v === 'COCOK' || (hasil && v) ? 'border-bq-tombol bg-bq-tombol text-white' : v === 'BERUBAH' ? 'border-bq-jingga bg-orange-50 text-orange-900 dark:bg-orange-950/40 dark:text-orange-100' : 'border-bq-garis bg-slate-100 text-bq-tinta dark:bg-white/10'
                  : 'border-bq-garis text-bq-redup')}>
                <input type="radio" name={`${id}-status`} checked={aktif} disabled={terkunci} className="sr-only" onChange={() => onUbah(hasil ? { ...isi, status: v ? 'COCOK' : undefined, jawaban: v || undefined } : { ...isi, status: (v || undefined) as StatusCatatan | undefined }, false)} />
                {teks}
              </label>
            );
          })}
        </div>
        <TandaSimpan status={status} onUlang={onUlang} />
      </div>

      <div className="mt-3 grid gap-3">
        {tampilJawaban && (
          <div>
            <label htmlFor={`${id}-j`} className="text-sm font-bold">{tanpaJawaban ? 'Jawabannya' : 'Jawaban yang benar'}</label>
            <textarea id={`${id}-j`} rows={2} maxLength={1000} readOnly={terkunci} value={isi.jawaban ?? ''} onChange={e => onUbah({ ...isi, jawaban: e.target.value }, true)} className={kelasIsi} />
          </div>
        )}
        <div>
          <label htmlFor={`${id}-c`} className="text-sm font-bold">Catatan</label>
          <textarea id={`${id}-c`} rows={2} maxLength={1000} readOnly={terkunci} value={isi.catatan ?? ''} onChange={e => onUbah({ ...isi, catatan: e.target.value }, true)} className={kelasIsi} />
        </div>
      </div>
      {isi.nama && <p className="mt-1 text-xs text-bq-redup">Terakhir dicatat {isi.nama}</p>}
    </article>
  );
}
