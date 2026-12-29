'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolUtama } from '@/components/ui/Tombol';
import { kelasKertas } from '@/components/pendaftaran/Bingkai';
import { Isian, Pilihan, PilihanBanyak } from '@/components/pendaftaran/isian';
import { GalatKirim, kirimApi, pesanGalat } from '@/components/pendaftaran/kirim';
import { bacaDraf, hapusDraf, simpanDraf } from '@/lib/draf';
import { langkahBergalat, periksaPertanyaan, periksaTatib } from '@/lib/wawancara/jawaban';
import { berlaku, cariPertanyaan, kolomTampil, LANGKAH, type Bagian, type Jawaban, type Kolom, type Konteks, type NilaiJawaban, type Pertanyaan } from '@/lib/wawancara/pertanyaan';
import { bacaTatib, pisahTatib, type PilihanTatib, type Tatib } from '@/lib/wawancara/tatib';
import { AturanLain, BacaTatib } from './BacaTatib';

type Data = Record<string, unknown>;
const titik = (v: unknown) => String(v ?? '').replace(/\D/g, '').slice(0, 9).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function IsiKolom({ k, label, petunjuk, besar, nilai, galat, onUbah }: {
  k: Kolom; label: string; petunjuk?: string; besar?: boolean; nilai: unknown; galat?: string; onUbah: (v: NilaiJawaban) => void;
}) {
  const umum = { nama: k.kunci, label, petunjuk, besar, galat, opsional: k.opsional };
  if (k.jenis === 'pilih') return <Pilihan {...umum} nilai={String(nilai ?? '')} onUbah={onUbah} opsi={k.opsi!} kolom="grid-cols-1 min-[400px]:grid-cols-2" />;
  if (k.jenis === 'banyak') return <PilihanBanyak {...umum} nilai={Array.isArray(nilai) ? nilai as string[] : []} onUbah={onUbah} opsi={k.opsi!} kolom="grid-cols-1 min-[400px]:grid-cols-2" />;
  if (k.jenis === 'angka') return <Isian {...umum} nilai={String(nilai ?? '')} onUbah={v => onUbah(v.replace(/\D/g, '').slice(0, 2))} inputMode="numeric" autoComplete="off" />;
  if (k.jenis === 'rupiah') return <Isian {...umum} nilai={titik(nilai)} onUbah={v => onUbah(v.replace(/\D/g, ''))} inputMode="numeric" autoComplete="off" placeholder="300.000" />;
  return <Isian {...umum} nilai={String(nilai ?? '')} onUbah={onUbah} baris={k.jenis === 'panjang' ? 3 : undefined} maxLength={k.jenis === 'teks' ? 150 : undefined} autoComplete="off" />;
}

/** Satu pertanyaan. Bila isinya hanya satu kolom, pertanyaannya langsung menjadi label kolom itu. */
function Tanya({ p, konteks, data, galat, onUbah }: { p: Pertanyaan; konteks: Konteks; data: Data; galat: Record<string, string>; onUbah: (kunci: string, v: NilaiJawaban) => void }) {
  const tampil = kolomTampil(p, data as Jawaban);
  const tunggal = p.kolom.filter(k => !k.bila).length === 1;
  const isi = (k: Kolom, utama: boolean) => (
    <IsiKolom key={k.kunci} k={k} besar={utama} label={utama ? p.tanya : k.label} petunjuk={utama ? p.petunjuk ?? k.petunjuk : k.petunjuk}
      nilai={data[k.kunci]} galat={galat[k.kunci]} onUbah={v => onUbah(k.kunci, v)} />
  );
  const daftar = p.dariDaftar?.(konteks);
  if (tunggal) return <div className="space-y-4">{tampil.map((k, i) => isi(k, i === 0))}{daftar && <p className="text-sm text-bq-redup">{daftar}</p>}</div>;
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-bold leading-snug">{p.tanya}</legend>
      {(p.petunjuk || daftar) && <p className="mt-1 text-sm text-bq-redup">{[daftar && `${daftar}.`, p.petunjuk].filter(Boolean).join(' ')}</p>}
      <div className={`mt-3 grid gap-4 ${tampil.every(k => k.jenis === 'teks' || k.jenis === 'angka') ? 'sm:grid-cols-2' : ''}`}>{tampil.map(k => isi(k, false))}</div>
    </fieldset>
  );
}

/** Formulir wawancara untuk satu bagian keluarga. Draf tersimpan di perangkat; setelah dikirim, terkunci. */
export function FormWawancara({ token, bagian, nomor, konteks, tatib }: {
  token: string; bagian: Bagian; nomor: string; konteks: Konteks; tatib: Tatib | null;
}) {
  const router = useRouter();
  const langkah = LANGKAH[bagian];
  const anak = bagian === 'anak';
  const { pokok: butir, lain } = pisahTatib(tatib?.butir ?? []);
  const KUNCI = `wawancara-${nomor}-${bagian}`;
  const [data, setData] = useState<Data>({});
  const [aktif, setAktif] = useState(0);
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [galatUmum, setGalatUmum] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [dipulihkan, setDipulihkan] = useState(false);
  const judul = useRef<HTMLHeadingElement>(null);
  const siap = useRef(false);
  const terkirim = useRef(false);

  useEffect(() => {
    const d = bacaDraf<Data>(KUNCI);
    if (d?.isi && Object.keys(d.isi).length) { setData(d.isi); setDipulihkan(true); }
    siap.current = true;
  }, [KUNCI]);
  useEffect(() => {
    if (!siap.current || terkirim.current) return;
    const t = setTimeout(() => { if (Object.keys(data).length) simpanDraf(KUNCI, data); }, 400);
    return () => clearTimeout(t);
  }, [data, KUNCI]);

  const buka = (i: number) => {
    setAktif(i); setGalatUmum(null);
    window.scrollTo({ top: 0 });
    setTimeout(() => judul.current?.focus({ preventScroll: true }), 0);
  };
  const tunjukkan = (g: Record<string, string>) => {
    setGalat(g);
    setTimeout(() => {
      // Urutan di layar, bukan urutan kunci galat, supaya yang dituju selalu yang paling atas.
      const el = Array.from(document.querySelectorAll<HTMLElement>('form [name]')).find(e => (e.getAttribute('name') ?? '') in g);
      (el?.closest('fieldset, li') ?? el)?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
    }, 0);
  };
  const ubah = (kunci: string, v: unknown) => {
    setData(d => ({ ...d, [kunci]: v }));
    setGalat(({ [kunci]: _dibuang, ...sisa }) => sisa);
  };
  const ubahTatib = (id: string, v: PilihanTatib) => {
    setData(d => ({ ...d, tatib: { ...bacaTatib(d.tatib), [id]: v } }));
    setGalat(({ [`tatib:${id}`]: _dibuang, ...sisa }) => sisa);
  };

  const kirim = async () => {
    setSibuk(true); setGalatUmum(null);
    try {
      await kirimApi('/api/pendaftaranbq/wawancara', 'POST', { token, bagian, tatibId: tatib?.id ?? null, jawaban: data });
      terkirim.current = true;
      hapusDraf(KUNCI);
      router.replace(`/pendaftaranbq/${token}/wawancara?terkirim=${bagian}`);
    } catch (e) {
      if (e instanceof GalatKirim && Object.keys(e.fields).length) { buka(langkahBergalat(bagian, e.fields)); tunjukkan(e.fields); }
      setGalatUmum(pesanGalat(e));
      setSibuk(false);
    }
  };
  const lanjut = () => {
    const l = langkah[aktif];
    const g = l.id === 'tatib' ? periksaTatib(butir, data).galat : periksaPertanyaan(l.pertanyaan, konteks, data).galat;
    if (Object.keys(g).length) { tunjukkan(g); return; }
    setGalat({});
    if (aktif < langkah.length - 1) buka(aktif + 1); else kirim();
  };

  const l = langkah[aktif];
  const terakhir = aktif === langkah.length - 1;
  const dijawab = butir.filter(b => bacaTatib(data.tatib)[b.id]).length;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 pb-28 pt-6 lg:pb-10">
      <div>
        <p className="text-sm font-bold text-bq-redup">Langkah {aktif + 1} dari {langkah.length}: {l.label}</p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">
          {langkah.map((x, i) => <span key={x.id} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= aktif ? 'bg-bq-hijau' : 'bg-bq-garis'}`} />)}
        </div>
      </div>
      {dipulihkan && aktif === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm dark:border-sky-900/60 dark:bg-sky-950/40">
          <span>{anak ? 'Jawabanmu yang tadi masih tersimpan.' : 'Isian Anda sebelumnya sudah dipulihkan.'}</span>
          <button type="button" onClick={() => { setData({}); hapusDraf(KUNCI); setDipulihkan(false); }} className="min-h-9 font-bold text-bq-biru underline">Mulai dari awal</button>
        </div>
      )}
      {galatUmum && <PesanGalat pesan={galatUmum} />}

      <form noValidate onSubmit={e => { e.preventDefault(); if (!sibuk) lanjut(); }} className={`p-5 sm:p-8 ${kelasKertas}`}>
        <h1 ref={judul} tabIndex={-1} className="mb-2 text-2xl font-extrabold tracking-tight outline-none sm:text-3xl">{l.judul}</h1>
        {l.id === 'ekonomi' && <p className="mb-6 text-bq-redup">Ditanyakan ke semua keluarga. Dipakai untuk menentukan besar bantuan, bukan diterima atau tidaknya.</p>}
        {aktif === 0 && <p className="mb-6 text-bq-redup">{anak
          ? 'Isi sendiri dengan bahasamu. Tidak ada jawaban yang salah, dan nanti kita ngobrol lagi soal ini.'
          : 'Diisi orang tua atau wali. Jawabannya hanya dibaca panitia dan akan dibicarakan lagi saat wawancara.'}</p>}

        {l.id !== 'tatib' ? (
          <div className="space-y-9">
            {l.pertanyaan.map(id => cariPertanyaan(id)!).filter(p => berlaku(p, konteks, data as Jawaban))
              .map(p => <Tanya key={p.id} p={p} konteks={konteks} data={data} galat={galat} onUbah={ubah} />)}
          </div>
        ) : butir.length === 0 ? (
          <p className="mt-4">{anak ? 'Tata tertibnya akan kita baca bareng petugas saat wawancara.' : 'Tata tertib akan dibacakan petugas saat wawancara.'}</p>
        ) : (
          <>
            <p className="text-bq-redup">{anak
              ? 'Baca pelan-pelan, lalu pilih sendiri. Kalau ada yang belum jelas atau berat, pilih “Mau tanya dulu”. Tidak apa-apa.'
              : 'Baca tiap aturan, lalu pilih. Yang ditandai “Mau tanya dulu” akan dijelaskan petugas saat wawancara.'}</p>
            <p aria-live="polite" className="sticky top-0 z-10 -mx-5 mb-4 mt-3 border-b border-bq-garis bg-bq-surface px-5 py-2 text-sm font-bold sm:-mx-8 sm:px-8">{dijawab} dari {butir.length} sudah {anak ? 'kamu jawab' : 'dijawab'}</p>
            <BacaTatib butir={butir} nilai={bacaTatib(data.tatib)} galat={galat} onUbah={ubahTatib} />
            <Isian nama="tatibTanya" label={anak ? 'Ada yang mau kamu tanyakan soal aturan ini?' : 'Ada yang ingin ditanyakan tentang tata tertib?'} opsional besar baris={3}
              nilai={String(data.tatibTanya ?? '')} onUbah={v => ubah('tatibTanya', v)} galat={galat.tatibTanya} className="border-t border-bq-garis pt-6" />
            {lain.length > 0 && (
              <section aria-labelledby="aturan-lain" className="mt-8 border-t border-bq-garis pt-6">
                <h2 id="aturan-lain" className="text-lg font-extrabold">Aturan lainnya</h2>
                <p className="mb-2 mt-1 text-sm text-bq-redup">{anak ? 'Tidak perlu dijawab sekarang. Kalau kamu diterima, semuanya kita baca bareng saat daftar ulang.' : 'Tidak perlu dijawab sekarang. Kalau diterima, semuanya dibaca lengkap dan ditandatangani saat daftar ulang.'}</p>
                <AturanLain butir={lain} />
              </section>
            )}
          </>
        )}
        {terakhir && <p className="mt-7 text-sm text-bq-redup">{anak ? 'Setelah dikirim, jawabanmu tidak bisa diubah dari sini. Kalau ada yang keliru, bilang saja saat wawancara.' : 'Setelah dikirim, jawabannya tidak bisa diubah dari sini. Kalau ada yang keliru, sampaikan saat wawancara.'}</p>}

        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-bq-garis bg-bq-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:mt-9 lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          {aktif > 0 && (
            <button type="button" onClick={() => { setGalat({}); buka(aktif - 1); }}
              className="tekan h-12 rounded-2xl border border-bq-garis px-5 font-bold hover:border-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">Kembali</button>
          )}
          <TombolUtama type="submit" aria-disabled={sibuk} className="h-12 min-w-0 flex-1 px-4 text-base lg:flex-none lg:px-8">
            {sibuk ? 'Mengirim…' : terakhir ? 'Kirim jawaban' : 'Lanjut'}
          </TombolUtama>
        </div>
      </form>
    </div>
  );
}
