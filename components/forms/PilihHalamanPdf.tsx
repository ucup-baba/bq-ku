'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Check, MagnifyingGlassPlus, SpinnerGap } from '@phosphor-icons/react';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { bukaPdf, gambarHalaman } from '@/lib/pdf/pdfjs-klien';
import { ambilHalamanPdf, namaBerkasTerpilih } from '@/lib/pdf/halaman';

const LEBAR_KECIL = 220;
const LEBAR_BESAR = 900;

/**
 * Langkah "pilih halaman" untuk PDF gabungan di Pindai Massal: gambar kecil tiap halaman + centang.
 * Hanya halaman tercentang yang disusun jadi PDF baru lalu diunggah & dipindai AI (hemat biaya).
 * PDF satu halaman langsung diteruskan tanpa langkah ini.
 */
export function PilihHalamanPdf({ berkas, onBatal, onSelesai }: {
  berkas: File; onBatal: () => void; onSelesai: (hasil: File) => void;
}) {
  const [total, setTotal] = useState(0);
  const [gambar, setGambar] = useState<Record<number, string>>({});
  const [dipilih, setDipilih] = useState<Set<number>>(new Set());
  const [galat, setGalat] = useState<string | null>(null);
  const [menyusun, setMenyusun] = useState(false);
  const [besar, setBesar] = useState<{ nomor: number; url: string | null } | null>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const selesaiRef = useRef(onSelesai);
  selesaiRef.current = onSelesai;

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const doc = await bukaPdf(berkas);
        if (batal) { doc.destroy(); return; }
        docRef.current = doc;
        if (doc.numPages <= 1) { selesaiRef.current(berkas); return; }
        setTotal(doc.numPages);
        setDipilih(new Set(Array.from({ length: doc.numPages }, (_, i) => i + 1)));
        for (let n = 1; n <= doc.numPages && !batal; n++) {
          const url = await gambarHalaman(doc, n, LEBAR_KECIL);
          if (!batal) setGambar(g => ({ ...g, [n]: url }));
        }
      } catch (e) {
        console.error('Gagal membaca PDF:', e);
        if (!batal) setGalat('PDF tidak bisa dibaca. Coba simpan ulang PDF-nya, atau unggah sebagai foto.');
      }
    })();
    return () => { batal = true; docRef.current?.destroy(); docRef.current = null; };
  }, [berkas]);

  const ubah = (n: number) => setDipilih(s => { const b = new Set(s); if (b.has(n)) b.delete(n); else b.add(n); return b; });
  const semua = Array.from({ length: total }, (_, i) => i + 1);

  const perbesar = async (n: number) => {
    setBesar({ nomor: n, url: null });
    const doc = docRef.current;
    if (!doc) return;
    const url = await gambarHalaman(doc, n, LEBAR_BESAR).catch(() => gambar[n] ?? null);
    setBesar(b => (b?.nomor === n ? { nomor: n, url } : b));
  };

  const lanjut = async () => {
    const halaman = [...dipilih];
    if (halaman.length === 0) return;
    if (halaman.length === total) return onSelesai(berkas);
    setMenyusun(true); setGalat(null);
    try {
      const data = await ambilHalamanPdf(await berkas.arrayBuffer(), halaman);
      onSelesai(new File([data as BlobPart], namaBerkasTerpilih(berkas.name, halaman, total), { type: 'application/pdf' }));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal menyusun PDF');
      setMenyusun(false);
    }
  };

  if (galat && total === 0) {
    return (
      <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
        <p>{galat}</p>
        <TombolLembut onClick={onBatal}>Kembali</TombolLembut>
      </div>
    );
  }

  if (total === 0) {
    return (
      <p className="flex items-center justify-center gap-2 py-10 text-sm font-semibold text-bq-redup">
        <SpinnerGap size={18} className="animate-spin" aria-hidden="true" /> Membaca halaman PDF…
      </p>
    );
  }

  if (besar) {
    const aktif = dipilih.has(besar.nomor);
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-bq-tinta">Halaman {besar.nomor} dari {total}</p>
          <div className="flex gap-2">
            <TombolLembut onClick={() => ubah(besar.nomor)} aria-pressed={aktif}>{aktif ? 'Jangan pakai' : 'Pakai halaman ini'}</TombolLembut>
            <TombolUtama onClick={() => setBesar(null)}>Kembali</TombolUtama>
          </div>
        </div>
        {besar.url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={besar.url} alt={`Halaman ${besar.nomor}`} className="block h-auto w-full rounded-xl border border-bq-garis" />
          : <span className="flex aspect-[3/4] items-center justify-center"><SpinnerGap size={28} className="animate-spin text-bq-redup" aria-hidden="true" /></span>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-sm font-bold text-bq-tinta">Halaman mana yang dipindai?</h4>
        <p className="truncate text-xs text-bq-redup" title={berkas.name}>{berkas.name}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-bq-tinta" aria-live="polite"><b>{dipilih.size}</b> dari {total} halaman dipilih</p>
        <div className="flex gap-1 font-bold">
          <button type="button" onClick={() => setDipilih(new Set(semua))} className="min-h-10 rounded-xl px-2 text-bq-biru hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">Pilih semua</button>
          <button type="button" onClick={() => setDipilih(new Set())} className="min-h-10 rounded-xl px-2 text-bq-redup hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">Kosongkan</button>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {semua.map(n => {
          const aktif = dipilih.has(n);
          return (
            <li key={n} className="relative">
              <button type="button" onClick={() => ubah(n)} aria-pressed={aktif} aria-label={`Halaman ${n}${aktif ? ', dipilih' : ''}`}
                className={`block w-full overflow-hidden rounded-xl border-2 bg-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru ${aktif ? 'border-bq-tombol' : 'border-bq-garis opacity-60 grayscale'}`}>
                {gambar[n]
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={gambar[n]} alt="" className="block h-auto w-full" />
                  : <span className="flex aspect-[3/4] items-center justify-center"><SpinnerGap size={18} className="animate-spin text-bq-redup" aria-hidden="true" /></span>}
                <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-bold text-white">Hal {n}</span>
                <span className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 ${aktif ? 'border-white bg-bq-tombol text-white' : 'border-slate-400 bg-white text-transparent'}`} aria-hidden="true">
                  <Check size={16} weight="bold" />
                </span>
              </button>
              <button type="button" onClick={() => perbesar(n)} aria-label={`Perbesar halaman ${n}`}
                className="absolute bottom-1.5 right-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
                <MagnifyingGlassPlus size={18} weight="bold" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      {galat && <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>}

      <div className="sticky bottom-0 -mb-2 flex gap-2 bg-bq-surface pb-2 pt-3">
        <TombolLembut onClick={onBatal} disabled={menyusun}>Batal</TombolLembut>
        <TombolUtama onClick={lanjut} disabled={dipilih.size === 0 || menyusun} className="flex-1">
          {menyusun ? 'Menyiapkan…' : dipilih.size === 0 ? 'Pilih halaman dulu' : `Pakai ${dipilih.size} halaman`}
        </TombolUtama>
      </div>
    </div>
  );
}
