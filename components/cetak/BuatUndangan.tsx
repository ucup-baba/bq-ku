'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Printer, WhatsappLogo } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { kelasInput } from '@/components/ui/kelas';
import { kelasTombolLembut, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { bacaDraf, simpanDraf } from '@/lib/draf';
import { tautanWa } from '@/lib/pendaftaran/pesan';
import { pesanUndangan, saringPenerima, undanganAwal, ttdUntuk, yangKurang, type Penerima, type Pengesah, type SaringPenerima, type Undangan } from '@/lib/surat/undangan';
import { CSS_CETAK, KELAS_KERTAS, useSkalaA4 } from './a4';
import { SuratUndangan } from './SuratUndangan';

const KUNCI = 'undangan_wali';
type Tujuan = 'semua' | 'nama';
type Simpanan = { undangan: Undangan; terkirim: string[]; tujuan?: Tujuan; pakaiTtd?: boolean };
// Santri baru belum mondok, jadi walinya tidak ikut terundang kecuali dipilih.
const SEMUA: SaringPenerima = { q: '', gender: 'SEMUA', jenjang: 'SEMUA', masuk: 'MONDOK' };

type Isian = { n: keyof Undangan; label: string; ket?: string; tipe?: 'date' | 'time' | 'panjang'; maks?: number; contoh?: string; separuh?: boolean };
const ACARA: Isian[] = [
  { n: 'acara', label: 'Nama acara', maks: 90 },
  { n: 'keterangan', label: 'Keterangan acara', ket: 'boleh kosong', maks: 90 },
  { n: 'tanggal', label: 'Tanggal', tipe: 'date', separuh: true },
  { n: 'jam', label: 'Jam', tipe: 'time', separuh: true },
  { n: 'tempat', label: 'Tempat', maks: 120 },
];
const SURAT: Isian[] = [
  { n: 'pembuka', label: 'Kalimat pembuka', tipe: 'panjang', maks: 500 },
  { n: 'catatan', label: 'Catatan untuk wali', ket: 'boleh kosong', tipe: 'panjang', maks: 500 },
  { n: 'nomor', label: 'Nomor surat', ket: 'kosong = ditulis tangan', maks: 40, contoh: 'Contoh: 12/PBQ/XII/2026' },
  { n: 'tanggalSurat', label: 'Tanggal surat', tipe: 'date' },
  { n: 'jabatan', label: 'Penanda tangan', maks: 80 },
  { n: 'nama', label: 'Nama penanda tangan', ket: 'kosong = ditulis tangan', maks: 60 },
];

/** Undangan untuk wali: satu isian, lalu dicetak per wali atau dikirim lewat WhatsApp satu per satu. */
export function BuatUndangan({ penerima, hariIni, pengesah }: { penerima: Penerima[]; hariIni: string; pengesah: Pengesah }) {
  const [u, setU] = useState<Undangan>(() => undanganAwal(hariIni, pengesah.nama));
  const [terkirim, setTerkirim] = useState<string[]>([]);
  const [siap, setSiap] = useState(false);
  const [saring, setSaring] = useState<SaringPenerima>(SEMUA);
  const [pakaiTtd, setPakaiTtd] = useState(true);
  const [lewati, setLewati] = useState<string[]>([]);
  const [tujuan, setTujuan] = useState<Tujuan>('semua');
  const { skala, wadah } = useSkalaA4();

  useEffect(() => {
    const d = bacaDraf<Simpanan>(KUNCI)?.isi;
    if (d?.undangan) { setU(a => ({ ...a, ...d.undangan })); setTerkirim(d.terkirim ?? []); setTujuan(d.tujuan ?? 'semua'); setPakaiTtd(d.pakaiTtd ?? true); }
    setSiap(true);
  }, []);
  useEffect(() => { if (siap) simpanDraf<Simpanan>(KUNCI, { undangan: u, terkirim, tujuan, pakaiTtd }); }, [siap, u, terkirim, tujuan, pakaiTtd]);

  const umum = tujuan === 'semua';
  const tampak = saringPenerima(penerima, saring);
  const dipilih = tampak.filter(p => !lewati.includes(p.id));
  const kurang = yangKurang(u);
  const ttd = ttdUntuk(u, pengesah);
  const sudah = dipilih.filter(p => terkirim.includes(p.id)).length;
  const surat: { id: string; nama: string | null }[] = umum || !dipilih.length ? [{ id: 'umum', nama: null }] : dipilih;
  const bisaCetak = !kurang.length && (umum || dipilih.length > 0);

  const mulaiBaru = () => {
    if (!window.confirm('Kosongkan isi undangan ini dan semua tanda "sudah dikirim"?')) return;
    setU(undanganAwal(hariIni, pengesah.nama)); setTerkirim([]); setLewati([]); setSaring(SEMUA); setTujuan('semua'); setPakaiTtd(true);
  };
  const isian = ({ n, label, ket, tipe, maks, contoh, separuh }: Isian) => {
    const atribut = { id: `undangan-${n}`, value: u[n], maxLength: maks, placeholder: contoh, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setU(a => ({ ...a, [n]: e.target.value })), className: `${kelasInput} mt-1.5 min-w-0` };
    return (
      <div key={n} className={separuh ? 'min-w-0' : 'col-span-2 min-w-0'}>
        <label htmlFor={atribut.id} className="text-sm font-bold">{label}{ket && <span className="font-normal text-bq-redup"> ({ket})</span>}</label>
        {tipe === 'panjang' ? <textarea rows={4} {...atribut} /> : <input type={tipe ?? 'text'} {...atribut} />}
      </div>
    );
  };

  return (
    <main className="min-h-dvh bg-bq-bg text-bq-tinta print:min-h-0 print:bg-white">
      <style>{CSS_CETAK}</style>
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-5 sm:px-8 lg:grid-cols-[23rem_minmax(0,1fr)] lg:gap-10 lg:py-10 print:block print:max-w-none print:p-0">
        <div className="min-w-0 space-y-7 print:hidden">
          <div>
            <Link href="/surat" className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-bq-redup hover:text-bq-tinta focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru"><ArrowLeft size={18} weight="bold" aria-hidden="true" /> Surat santri</Link>
            <h1 className="text-2xl font-extrabold tracking-tight">Undangan wali</h1>
            <p className="mt-1 text-sm text-bq-redup">Isi sekali, lalu cetak untuk tiap wali atau kirim lewat WhatsApp.</p>
          </div>
          <section aria-labelledby="undangan-acara" className="space-y-3">
            <h2 id="undangan-acara" className="text-lg font-extrabold">1. Acara</h2>
            <div className="grid grid-cols-2 gap-3">{ACARA.map(isian)}</div>
            <details className="rounded-2xl border border-bq-garis bg-bq-surface px-4">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">Ubah isi surat dan penanda tangan</summary>
              <div className="grid grid-cols-2 gap-3 pb-4 pt-1">{SURAT.map(isian)}</div>
            </details>
            <TombolLembut onClick={mulaiBaru} className="w-full">Mulai undangan baru</TombolLembut>
          </section>
          <section aria-labelledby="undangan-penerima" className="space-y-3">
            <h2 id="undangan-penerima" className="text-lg font-extrabold">2. Penerima</h2>
            <ChipPilihan label="Tujuan undangan" nilai={tujuan} onPilih={setTujuan} opsi={[{ value: 'semua', label: 'Semua ortu/wali' }, { value: 'nama', label: 'Per santri' }]} />
            <p className="text-sm text-bq-redup">{umum ? 'Satu surat dan satu pesan untuk semua, cocok untuk grup wali.' : 'Tiap surat dan pesan menyebut nama santrinya.'}</p>
            {kurang.length > 0 && <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Isi dulu {kurang.join(', ')}.</p>}
            {umum && !kurang.length && (
              <a href={`https://wa.me/?text=${encodeURIComponent(pesanUndangan(u, null))}`} target="_blank" rel="noopener noreferrer" className={`${kelasTombolLembut} w-full`}><WhatsappLogo size={18} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Kirim ke grup WhatsApp</a>
            )}
            {!umum && (<>
            {penerima.some(p => p.baru) && (
              <ChipPilihan label="Sudah mondok atau santri baru" nilai={saring.masuk} onPilih={masuk => setSaring(s => ({ ...s, masuk }))} opsi={[{ value: 'MONDOK', label: 'Sudah mondok' }, { value: 'BARU', label: 'Santri baru' }, { value: 'SEMUA', label: 'Semua' }]} />
            )}
            <ChipPilihan label="Putra atau putri" nilai={saring.gender} onPilih={gender => setSaring(s => ({ ...s, gender }))} opsi={[{ value: 'SEMUA', label: 'Semua' }, { value: 'IKHWAN', label: 'Putra' }, { value: 'AKHWAT', label: 'Putri' }]} />
            <ChipPilihan label="Jenjang" nilai={saring.jenjang} onPilih={jenjang => setSaring(s => ({ ...s, jenjang }))} opsi={[{ value: 'SEMUA', label: 'Semua jenjang' }, { value: 'SMP', label: 'SMP' }, { value: 'SMA', label: 'SMA' }, { value: 'SMK', label: 'SMK' }]} />
            <input type="search" aria-label="Cari nama santri" placeholder="Cari nama santri" value={saring.q} onChange={e => setSaring(s => ({ ...s, q: e.target.value }))} className={kelasInput} />
            <p className="text-sm text-bq-redup" aria-live="polite">{dipilih.length} santri dipilih, {sudah} sudah dikirimi WhatsApp.</p>
            <ul className="max-h-[26rem] divide-y divide-bq-garis overflow-y-auto rounded-2xl border border-bq-garis bg-bq-surface">
              {tampak.map(p => {
                const kirim = terkirim.includes(p.id);
                const ikut = !lewati.includes(p.id);
                return (
                  <li key={p.id} className="flex items-center gap-2 py-1 pl-4 pr-2">
                    <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={ikut} className="h-5 w-5 shrink-0 accent-bq-tombol" onChange={() => setLewati(l => (ikut ? [...l, p.id] : l.filter(x => x !== p.id)))} />
                      <span className="min-w-0"><span className="block truncate text-sm font-bold">{p.nama}</span><span className="block text-xs text-bq-redup">{p.jenjang} kelas {p.kelas}{p.baru && <strong className="text-violet-800 dark:text-violet-200">, santri baru {p.baru}</strong>}</span></span>
                    </label>
                    {!p.wa ? <span className="shrink-0 px-2 text-xs text-bq-redup">Tanpa nomor</span> : (
                      <>
                        {kirim && <button type="button" onClick={() => setTerkirim(t => t.filter(x => x !== p.id))} aria-label={`Hapus tanda sudah dikirim untuk wali ${p.nama}`} title="Hapus tanda sudah dikirim" className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-bold text-bq-hijau focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru"><Check size={16} weight="bold" aria-hidden="true" /> Dikirim</button>}
                        {ikut && !kurang.length && <a href={tautanWa(p.wa, pesanUndangan(u, p.nama))} target="_blank" rel="noopener noreferrer" onClick={() => setTerkirim(t => (t.includes(p.id) ? t : [...t, p.id]))}
                          aria-label={`Kirim undangan ke wali ${p.nama} lewat WhatsApp`} title="Kirim lewat WhatsApp" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-bq-hijau hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru dark:hover:bg-slate-800"><WhatsappLogo size={22} weight="fill" aria-hidden="true" /></a>}
                      </>
                    )}
                  </li>
                );
              })}
              {!tampak.length && <li className="p-4 text-center text-sm text-bq-redup">Tidak ada santri yang cocok.</li>}
            </ul>
            <p className="text-sm text-bq-redup">Tanda dikirim muncul setelah tombol WhatsApp ditekan, dan hanya tersimpan di perangkat ini.</p>
            </>)}
          </section>
          <section aria-labelledby="undangan-cetak" className="space-y-3">
            <h2 id="undangan-cetak" className="text-lg font-extrabold">3. Cetak</h2>
            <label className={`flex min-h-11 items-center gap-3 text-sm ${ttd ? 'cursor-pointer' : 'text-bq-redup'}`}>
              <input type="checkbox" checked={!!ttd && pakaiTtd} disabled={!ttd} onChange={e => setPakaiTtd(e.target.checked)} className="h-5 w-5 shrink-0 accent-bq-tombol" />
              Pasang tanda tangan {pengesah.nama}
            </label>
            <TombolUtama ikon={Printer} className="w-full" disabled={!bisaCetak} onClick={() => window.print()}>{umum ? 'Cetak surat' : `Cetak ${dipilih.length} surat`}</TombolUtama>
            <p className="text-sm text-bq-redup">Kertas A4. Untuk menyimpan PDF, pilih “Simpan sebagai PDF” di layar cetak.</p>
          </section>
        </div>
        <div className="min-w-0 lg:sticky lg:top-10 lg:self-start print:static">
          <p className="mb-2 text-sm text-bq-redup print:hidden">{surat.length > 1 ? `Contoh surat pertama dari ${surat.length}` : 'Contoh surat'}</p>
          <div ref={wadah} className="min-w-0">
            {surat.map((s, i) => <div key={s.id} style={{ zoom: skala }} className={`${KELAS_KERTAS} ${i ? 'hidden print:block' : ''}`}><SuratUndangan u={u} nama={s.nama} umum={umum} ttd={pakaiTtd ? ttd : null} /></div>)}
          </div>
        </div>
      </div>
    </main>
  );
}
