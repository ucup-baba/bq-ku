'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CaretDown } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { kelasKartu } from '@/components/ui/Kartu';
import { kirimApi, pesanGalat } from '@/components/pendaftaran/kirim';
import { PEGANGAN, type Catatan, type IsiCatatan, type IsiNilai, type KunciNilai, type Nilai, type StatusCatatan } from '@/lib/wawancara/nilai';
import { berlaku, PERTANYAAN, tampilJawaban, terjawab, type Bagian, type Jawaban, type Konteks, type Pertanyaan, type Topik, labelUmum } from '@/lib/wawancara/pertanyaan';
import { bacaTatib, bandingkanTatib, kunciButir, KUNCI_TANYA_TATIB, KUNCI_TATIB, NAMA_KELOMPOK, pisahTatib, type BandingTatib, type Kelompok, type PilihanTatib, type Tatib } from '@/lib/wawancara/tatib';
import { AturanLain, IsiButir } from './BacaTatib';
import { HasilWawancara } from './HasilWawancara';
import { KartuTanya } from './KartuTanya';
import { useCatat } from './useCatat';

type Tab = Topik | 'hasil';
type Saring = 'semua' | Bagian;
const JEDA_KETIK = 700;
const TAB: { value: Tab; label: string }[] = [{ value: 'akademik', label: 'Akademik' }, { value: 'ekonomi', label: 'Ekonomi' }, { value: 'tatib', label: 'Tata tertib' }, { value: 'hasil', label: 'Hasil' }];
const LABEL_TATIB: Record<StatusCatatan, string> = { COCOK: 'Sudah setuju', BERUBAH: 'Masih keberatan' };
const NAMA_PILIHAN: Record<PilihanTatib, string> = { SETUJU: 'Paham dan setuju', TANYA: 'Mau tanya dulu' };

export type DataRuang = {
  santriId: string; panggilan: string; kelompok: Kelompok; konteks: Konteks;
  ortu: Record<string, unknown> | null; anak: Record<string, unknown> | null;
  tatib: Tatib | null; catatan: Catatan; nilai: Nilai; selesai: boolean; rapor: { label: string; url: string }[];
};

function Pegangan() {
  // Di laptop ada ruang di samping, jadi langsung terbuka.
  const [buka, setBuka] = useState(false);
  useEffect(() => { setBuka(window.matchMedia('(min-width: 1024px)').matches); }, []);
  return (
    <details open={buka} onToggle={e => setBuka(e.currentTarget.open)} className={`group ${kelasKartu('biasa', 'p-4 sm:p-5')}`}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 font-extrabold focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru [&::-webkit-details-marker]:hidden">
        Urutan dan pegangan <CaretDown size={18} weight="bold" aria-hidden="true" className="transition-transform group-open:rotate-180" />
      </summary>
      <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">{PEGANGAN.map(p => <li key={p}>{p}</li>)}</ul>
    </details>
  );
}

/** Layar petugas saat wawancara: pertanyaan per bagian, jawaban keluarga, catatan yang tersimpan sendiri, dan hasilnya. */
export function RuangWawancara({ d }: { d: DataRuang }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('akademik');
  const [saring, setSaring] = useState<Saring>('semua');
  const [catatan, setCatatan] = useState(d.catatan);
  const [nilai, setNilai] = useState(d.nilai);
  const [terkunci, setTerkunci] = useState(d.selesai);
  const { status, catat, tuntaskan } = useCatat(d.santriId);
  const atas = useRef<HTMLDivElement>(null);

  const jawabanOrtu = (d.ortu ?? {}) as Jawaban, jawabanAnak = (d.anak ?? {}) as Jawaban;
  const tatibOrtu = bacaTatib(d.ortu?.[KUNCI_TATIB]), tatibAnak = bacaTatib(d.anak?.[KUNCI_TATIB]);
  const { pokok, lain } = pisahTatib(d.tatib?.butir ?? []);
  const banding = bandingkanTatib(pokok, tatibOrtu, tatibAnak);
  const bahas = banding.filter(b => b.bahas), setuju = banding.filter(b => !b.bahas);
  const pertanyaan = PERTANYAAN.filter(p => berlaku(p, d.konteks, p.oleh === 'ortu' ? jawabanOrtu : jawabanAnak));
  const wajibTanya = [...pertanyaan.map(p => p.id), ...bahas.map(b => kunciButir(b.butir.id))];
  const belum = (kunci: string[]) => kunci.filter(k => !catatan[k]?.status).length;
  const kunciTopik = (t: Topik) => [...pertanyaan.filter(p => p.topik === t).map(p => p.id), ...(t === 'tatib' ? bahas.map(b => kunciButir(b.butir.id)) : [])];

  const ubahCatatan = (kunci: string) => ({ nama: _nama, pada: _pada, ...isi }: IsiCatatan, mengetik: boolean) => {
    setCatatan(c => ({ ...c, [kunci]: isi }));
    catat({ kolom: 'catatan', kunci, isi: { status: isi.status, jawaban: isi.jawaban, catatan: isi.catatan } }, mengetik ? JEDA_KETIK : 0);
  };
  const ubahNilai = (kunci: KunciNilai, { pilihan, alasan, rupiah }: IsiNilai, mengetik: boolean) => {
    const isi = { pilihan, alasan, rupiah: pilihan === 'SUBSIDI_SEBAGIAN' ? rupiah : null };
    setNilai(n => ({ ...n, [kunci]: isi }));
    catat({ kolom: 'nilai', kunci, isi }, mengetik ? JEDA_KETIK : 0);
  };
  const tutup = async (selesai: boolean): Promise<string | null> => {
    try {
      if (!(await tuntaskan())) return 'Ada catatan yang belum tersimpan. Periksa internet, lalu coba lagi.';
      await kirimApi(`/api/pendaftaran/${d.santriId}/wawancara`, 'PUT', { selesai });
      setTerkunci(selesai);
      router.refresh();
      return null;
    } catch (e) { return pesanGalat(e); }
  };
  const pindah = (t: Tab) => { setTab(t); atas.current?.scrollIntoView({ block: 'start' }); };

  const kartu = (p: Pertanyaan) => {
    const j = p.oleh === 'ortu' ? jawabanOrtu : jawabanAnak;
    const terisi = p.kolom.filter(k => terjawab(j[k.kunci])).map(k => ({ label: p.kolom.length > 1 ? (labelUmum(k.label) ? '' : k.label) : '', nilai: tampilJawaban(k, j[k.kunci]) }));
    const daftar = p.dariDaftar?.(d.konteks);
    return (
      <KartuTanya key={p.id} siapa={p.oleh === 'ortu' ? 'Pengurus bertanya kepada orang tua' : `Petugas bertanya kepada ${d.panggilan}`} tanya={p.tanya} jawaban={terisi} gali={p.gali} contoh={p.contoh} langsung={p.langsung} hasil={p.hasil}
        lampiran={(daftar || (p.id === 'riwayatSekolah')) && (
          <div className="mt-2 text-sm">
            {daftar && <p className="text-bq-redup">{daftar}</p>}
            {p.id === 'riwayatSekolah' && (d.rapor.length
              ? <p className="flex flex-wrap gap-x-4">{d.rapor.map(r => <a key={r.label} href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center font-bold text-bq-biru underline">{r.label}</a>)}</p>
              : <p className="text-bq-redup">Foto rapor belum dikirim. Minta lihat rapor aslinya.</p>)}
          </div>
        )}
        isi={catatan[p.id] ?? {}} onUbah={ubahCatatan(p.id)} terkunci={terkunci} status={status[`catatan:${p.id}`]} onUlang={tuntaskan} />
    );
  };
  const kartuButir = ({ butir, ortu, anak }: BandingTatib) => {
    const kunci = kunciButir(butir.id);
    const jawab = [...(d.ortu ? [{ label: 'Orang tua', nilai: ortu ? NAMA_PILIHAN[ortu] : 'Belum dijawab' }] : []), ...(d.anak ? [{ label: d.panggilan, nilai: anak ? NAMA_PILIHAN[anak] : 'Belum dijawab' }] : [])];
    return <KartuTanya key={kunci} siapa={butir.pasal || 'Aturan'} tanya={butir.judul} jawaban={jawab} label={LABEL_TATIB} lampiran={<div className="text-sm"><IsiButir butir={butir} /></div>}
      isi={catatan[kunci] ?? {}} onUbah={ubahCatatan(kunci)} terkunci={terkunci} status={status[`catatan:${kunci}`]} onUlang={tuntaskan} />;
  };

  const tampil = tab === 'hasil' ? [] : pertanyaan.filter(p => p.topik === tab && (saring === 'semua' || p.oleh === saring));
  // Mulai dari anak: pertanyaannya lebih ringan.
  const urut = [...tampil.filter(p => p.oleh === 'anak'), ...tampil.filter(p => p.oleh === 'ortu')];
  const adaDua = tab !== 'hasil' && tab !== 'ekonomi';
  const tanyaTatib = ([['Orang tua', d.ortu], [d.panggilan, d.anak]] as const).flatMap(([s, j]) => (typeof j?.[KUNCI_TANYA_TATIB] === 'string' ? [[s, j[KUNCI_TANYA_TATIB] as string]] : []));

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
      <aside className="lg:sticky lg:top-6 lg:order-2"><Pegangan /></aside>
      <div ref={atas} className="min-w-0 scroll-mt-4 space-y-3">
        <div className="sticky top-0 z-10 -mx-1 bg-bq-bg/95 px-1 py-2 backdrop-blur">
          <ChipPilihan<Tab> label="Bagian wawancara" nilai={tab} onPilih={pindah} opsi={TAB} />
        </div>
        <section aria-label={TAB.find(t => t.value === tab)!.label} className={kelasKartu('biasa', 'p-4 sm:p-6')}>
          {tab === 'hasil' ? (
            <HasilWawancara nilai={nilai} belumDitanya={belum(wajibTanya)} terkunci={terkunci} status={status} onUbah={ubahNilai} onUlang={tuntaskan} onTutup={tutup} />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-bq-garis pb-3">
                <p aria-live="polite" className="text-sm font-bold">{kunciTopik(tab).length - belum(kunciTopik(tab))} dari {kunciTopik(tab).length} sudah ditanyakan</p>
                {tab === 'tatib' && bahas.length > 0 && <a href="#aturan-pondok" className="inline-flex min-h-9 items-center text-sm font-bold text-bq-biru underline">{bahas.length} aturan perlu dibahas</a>}
                {adaDua && <ChipPilihan<Saring> label="Tampilkan pertanyaan untuk" nilai={saring} onPilih={setSaring} opsi={[{ value: 'semua', label: 'Semua' }, { value: 'anak', label: 'Anak' }, { value: 'ortu', label: 'Orang tua' }]} />}
              </div>
              <div className="divide-y divide-bq-garis">{urut.map(kartu)}</div>
              {tab === 'tatib' && (
                <div id="aturan-pondok" className="scroll-mt-16 border-t border-bq-garis pt-6">
                  <h2 className="text-lg font-extrabold">Aturan pondok</h2>
                  {tanyaTatib.map(([s, t]) => <p key={s} className="mt-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-950 dark:bg-orange-950/40 dark:text-orange-100"><b>{s} bertanya:</b> {t}</p>)}
                  {!d.tatib ? (
                    <p className="mt-2 text-sm">Tata tertib {NAMA_KELOMPOK[d.kelompok].toLowerCase()} belum diisi. <Link href="/pendaftaran/tatib" className="font-bold text-bq-biru underline">Isi tata tertib</Link></p>
                  ) : (
                    <>
                      <p className="mt-1 text-sm text-bq-redup">{!d.ortu && !d.anak ? 'Keluarga belum membacanya di formulir. Bacakan yang penting, lalu tandai.'
                        : bahas.length ? 'Yang perlu dibahas: masih ada pertanyaan, atau belum disetujui keduanya.' : `Semua aturan${lain.length ? ' pokok' : ''} sudah dibaca dan disetujui orang tua dan anak.`}</p>
                      {bahas.length > 0 && <div className="mt-4 divide-y divide-bq-garis">{bahas.map(kartuButir)}</div>}
                      {setuju.length > 0 && (
                        <details className="group mt-3 border-t border-bq-garis pt-3">
                          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru [&::-webkit-details-marker]:hidden">
                            {setuju.length} aturan sudah disetujui keduanya <CaretDown size={16} weight="bold" aria-hidden="true" className="transition-transform group-open:rotate-180" />
                          </summary>
                          <ul className="mt-2 space-y-5 text-sm">{setuju.map(({ butir }) => <li key={butir.id}><h3 className="text-base font-extrabold">{butir.judul}</h3><IsiButir butir={butir} /></li>)}</ul>
                        </details>
                      )}
                      {lain.length > 0 && (
                        <details className="group mt-3 border-t border-bq-garis pt-3">
                          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru [&::-webkit-details-marker]:hidden">
                            {lain.length} aturan lainnya, dibaca lengkap saat daftar ulang <CaretDown size={16} weight="bold" aria-hidden="true" className="transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="mt-2 text-sm"><AturanLain butir={lain} /></div>
                        </details>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
