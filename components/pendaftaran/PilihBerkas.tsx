'use client';
import { useEffect, useId, useState } from 'react';
import { Camera, CheckCircle, FilePdf, Trash } from '@phosphor-icons/react';
import { BERKAS_DAFTAR, periksaBerkas, TERIMA_BERKAS, TERIMA_FOTO, type KategoriDaftar } from '@/lib/pendaftaran/berkas';

export type BerkasTerpilih = Partial<Record<KategoriDaftar, File>>;

function Pratinjau({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file.type.startsWith('image/')) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <FilePdf size={28} weight="duotone" className="text-rose-600" aria-hidden="true" />}
    </span>
  );
}

function BarisBerkas({ b, file, onPilih }: { b: (typeof BERKAS_DAFTAR)[number]; file?: File; onPilih: (f: File | null) => void }) {
  const id = useId();
  const [galat, setGalat] = useState<string | null>(null);
  const pilih = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    // Foto besar akan dikecilkan sebelum dikirim, jadi batas ukuran hanya berlaku untuk PDF.
    const salah = periksaBerkas({ kategori: b.kategori, mime: f.type, ukuran: f.type.startsWith('image/') ? Math.min(f.size, 1) : f.size });
    setGalat(salah);
    if (!salah) onPilih(f);
  };
  return (
    <li className="py-3.5 first:pt-0">
      <div className="flex items-center gap-3">
        {file ? <Pratinjau file={file} /> : (
          <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-bq-garis text-bq-redup"><Camera size={24} /></span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-snug">{b.label}</p>
          {file
            ? <p className="flex items-center gap-1 text-sm font-semibold text-bq-hijau"><CheckCircle size={16} weight="fill" aria-hidden="true" /> Siap dikirim</p>
            : <p className="text-sm text-bq-redup">{b.petunjuk}</p>}
        </div>
        {file && (
          <button type="button" onClick={() => onPilih(null)} aria-label={`Hapus ${b.label}`} title="Hapus"
            className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-bq-redup hover:text-rose-600"><Trash size={20} aria-hidden="true" /></button>
        )}
        <label htmlFor={id} className="tekan inline-flex h-11 shrink-0 cursor-pointer items-center rounded-2xl border border-bq-garis bg-bq-surface px-4 text-sm font-bold hover:border-bq-hijau has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru">
          {file ? 'Ganti' : 'Pilih'}<span className="sr-only"> {b.label}</span>
          <input id={id} type="file" accept={b.kategori === 'PAS_FOTO' ? TERIMA_FOTO : TERIMA_BERKAS} onChange={pilih} className="sr-only" />
        </label>
      </div>
      {galat && <p role="alert" className="mt-2 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>}
    </li>
  );
}

/** Daftar berkas pada langkah 4: yang wajib dulu, lalu yang hanya bila punya. */
export function PilihBerkas({ berkas, onUbah }: { berkas: BerkasTerpilih; onUbah: (b: BerkasTerpilih) => void }) {
  const ubah = (k: KategoriDaftar) => (f: File | null) => {
    const baru = { ...berkas };
    if (f) baru[k] = f; else delete baru[k];
    onUbah(baru);
  };
  const kelompok = (wajib: boolean) => (
    <ul className="divide-y divide-bq-garis">
      {BERKAS_DAFTAR.filter(b => b.wajib === wajib).map(b => <BarisBerkas key={b.kategori} b={b} file={berkas[b.kategori]} onPilih={ubah(b.kategori)} />)}
    </ul>
  );
  return (
    <div className="space-y-7">
      <p className="text-base text-bq-redup">Foto langsung dari HP sudah cukup, asal terang dan tulisannya terbaca. Berkas yang belum siap boleh dilewati dan disusulkan nanti.</p>
      <section aria-labelledby="berkas-wajib"><h3 id="berkas-wajib" className="mb-3 text-base font-extrabold">Berkas yang diperlukan</h3>{kelompok(true)}</section>
      <section aria-labelledby="berkas-lain"><h3 id="berkas-lain" className="mb-3 text-base font-extrabold">Bila ada</h3>{kelompok(false)}</section>
    </div>
  );
}
