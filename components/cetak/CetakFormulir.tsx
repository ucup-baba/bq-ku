'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { kelasInput } from '@/components/ui/kelas';
import { TombolUtama } from '@/components/ui/Tombol';
import { tahunAjaran } from '@/lib/pendaftaran/status';
import type { Kelompok, Tatib } from '@/lib/wawancara/tatib';
import { KertasDaftarUlang, KertasPendaftaran, KertasTatib, KertasTatibLengkap, KertasWawancara, type CalonDiterima, type Pengembalian } from './FormulirKertas';

type Jenis = 'daftar' | 'ortu' | 'anak' | 'ulang' | Kelompok | `lengkap-${Kelompok}`;
const LEBAR_A4 = 794;
const CSS_CETAK = `
@page { size: A4 portrait; margin: 10mm 14mm; }
@media print {
  /* Tanpa color-scheme terang, pinggiran kertas ikut hitam di mode gelap. */
  html, body { background: #fff !important; color-scheme: light !important; }
  .kertas { zoom: 1 !important; width: auto !important; padding: 0 !important; margin: 0 !important; box-shadow: none !important; }
  .kertas + .kertas { break-before: page; }
}`;

/** Pilih lembar yang diperlukan, lihat hasilnya, lalu cetak atau simpan sebagai PDF. */
export function CetakFormulir({ tahunMasuk, kontakWa, tatib, calon }: { calon: CalonDiterima | null; tahunMasuk: number; kontakWa: string | null; tatib: Record<Kelompok, Tatib | null> }) {
  const [pilih, setPilih] = useState<Jenis[]>([calon ? 'ulang' : 'daftar']);
  const [kembali, setKembali] = useState<Pengembalian>({ tempat: '', batas: '' });
  const [skala, setSkala] = useState(1);
  const wadah = useRef<HTMLDivElement>(null);
  const tahun = tahunAjaran(tahunMasuk);

  // Di HP, kertas A4 dikecilkan supaya terlihat utuh.
  useEffect(() => {
    const ukur = () => { if (wadah.current) setSkala(Math.min(1, wadah.current.clientWidth / LEBAR_A4)); };
    ukur();
    window.addEventListener('resize', ukur);
    return () => window.removeEventListener('resize', ukur);
  }, []);

  const lembar: { id: Jenis; label: string; isi: React.ReactNode | null }[] = [
    { id: 'daftar', label: 'Pendaftaran', isi: <KertasPendaftaran tahun={tahun} kontakWa={kontakWa} kembali={kembali} /> },
    { id: 'ortu', label: 'Wawancara, bagian orang tua', isi: <KertasWawancara bagian="ortu" tahun={tahun} /> },
    { id: 'anak', label: 'Wawancara, bagian calon santri', isi: <KertasWawancara bagian="anak" tahun={tahun} /> },
    { id: 'IKHWAN', label: 'Wawancara, tata tertib putra', isi: tatib.IKHWAN && <KertasTatib tatib={tatib.IKHWAN} tahun={tahun} /> },
    { id: 'AKHWAT', label: 'Wawancara, tata tertib putri', isi: tatib.AKHWAT && <KertasTatib tatib={tatib.AKHWAT} tahun={tahun} /> },
    { id: 'ulang', label: 'Daftar ulang', isi: <KertasDaftarUlang tahun={tahun} calon={calon} /> },
    { id: 'lengkap-IKHWAN', label: 'Daftar ulang, tata tertib lengkap putra', isi: tatib.IKHWAN && <KertasTatibLengkap tatib={tatib.IKHWAN} tahun={tahun} /> },
    { id: 'lengkap-AKHWAT', label: 'Daftar ulang, tata tertib lengkap putri', isi: tatib.AKHWAT && <KertasTatibLengkap tatib={tatib.AKHWAT} tahun={tahun} /> },
  ];
  const tampil = lembar.filter(l => l.isi && pilih.includes(l.id));

  return (
    <main className="min-h-dvh bg-bq-bg text-bq-tinta print:min-h-0 print:bg-white">
      <style>{CSS_CETAK}</style>
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-5 sm:px-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10 lg:py-10 print:block print:max-w-none print:p-0">
        <aside className="space-y-5 lg:sticky lg:top-10 lg:self-start print:hidden">
          <div>
            <Link href={calon ? `/pendaftaran/${calon.id}` : '/pendaftaran'} className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-bq-redup hover:text-bq-tinta focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru"><ArrowLeft size={18} weight="bold" aria-hidden="true" /> {calon ? calon.nama : 'Pendaftaran'}</Link>
            <h1 className="text-2xl font-extrabold tracking-tight">Cetak formulir</h1>
            <p className="mt-1 text-sm text-bq-redup">{calon ? 'Datanya sudah terisi. Sisanya diisi bersama saat keluarga datang.' : 'Untuk keluarga yang tidak bisa mengisi online, dan untuk daftar ulang.'}</p>
          </div>
          <fieldset className="min-w-0">
            <legend className="text-sm font-bold">Yang dicetak</legend>
            {lembar.map(l => (
              <label key={l.id} className={`flex min-h-11 items-center gap-3 ${l.isi ? 'cursor-pointer' : 'text-bq-redup'}`}>
                <input type="checkbox" checked={!!l.isi && pilih.includes(l.id)} disabled={!l.isi} className="h-5 w-5 shrink-0 accent-bq-tombol"
                  onChange={e => setPilih(p => (e.target.checked ? [...p, l.id] : p.filter(x => x !== l.id)))} />
                <span className="text-sm">{l.label}{!l.isi && ' (belum diisi)'}</span>
              </label>
            ))}
          </fieldset>
          {pilih.includes('daftar') && (
            <div className="space-y-3">
              {([['tempat', 'Serahkan ke', 'Contoh: kantor pondok'], ['batas', 'Paling lambat', 'Contoh: 28 Januari 2027']] as const).map(([n, label, contoh]) => (
                <div key={n}>
                  <label htmlFor={`kembali-${n}`} className="text-sm font-bold">{label} <span className="font-normal text-bq-redup">(boleh kosong)</span></label>
                  <input id={`kembali-${n}`} value={kembali[n]} maxLength={n === 'tempat' ? 90 : 40} placeholder={contoh} onChange={e => setKembali(k => ({ ...k, [n]: e.target.value }))} className={`${kelasInput} mt-1.5`} />
                </div>
              ))}
            </div>
          )}
          <TombolUtama ikon={Printer} className="w-full" disabled={!tampil.length} onClick={() => window.print()}>Cetak atau simpan PDF</TombolUtama>
          <p className="text-sm text-bq-redup">Pakai kertas A4 dan pilih cetak bolak-balik.</p>
        </aside>
        <div ref={wadah} className="min-w-0 space-y-6 print:space-y-0">
          {tampil.length === 0 && <p className="rounded-2xl border border-dashed border-bq-garis p-6 text-center text-bq-redup print:hidden">Pilih minimal satu lembar.</p>}
          {tampil.map((l, i) => (
            <div key={l.id} style={{ zoom: skala }} className="kertas mx-auto w-[210mm] bg-white px-[14mm] py-[10mm] text-black shadow-angkat [color-scheme:light]">
              {l.isi}
              {/* Formulir anak hanya satu muka. Baliknya dikosongkan supaya formulir berikutnya tidak menempel di lembar yang sama. */}
              {l.id === 'anak' && i < tampil.length - 1 && <div aria-hidden="true" data-balik-kosong className="hidden break-before-page print:block">&nbsp;</div>}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
