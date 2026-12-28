'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CircleNotch } from '@phosphor-icons/react';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolUtama } from '@/components/ui/Tombol';
import { bacaDraf, hapusDraf, simpanDraf } from '@/lib/draf';
import { labelBerkasDaftar, BERKAS_DAFTAR, type KategoriDaftar } from '@/lib/pendaftaran/berkas';
import { simpanBukti } from '@/lib/pendaftaran/bukti-tersimpan';
import { unggahBerkas } from '@/lib/pendaftaran/unggah';
import { tahunAjaran } from '@/lib/pendaftaran/status';
import { galatLangkah, langkahGalat, LANGKAH_DAFTAR, type IdLangkahDaftar } from '@/lib/validation/pendaftaran';
import { cleanNumericInput, formatDateIndonesian, formatNikDisplay, rapikanNamaOrang, rapikanNamaTempat } from '@/lib/utils/formatters';
import { BuktiTersimpan } from './BuktiTersimpan';
import { kelasKertas } from './Bingkai';
import { Isian, IsianTanggal, Pilihan } from './isian';
import { PilihBerkas, type BerkasTerpilih } from './PilihBerkas';

const KOSONG = {
  namaLengkap: '', namaPanggilan: '', jenisKelamin: '', nik: '', nisn: '', tempatLahir: '', tanggalLahir: '',
  statusSosial: '', namaAyah: '', namaIbu: '', pekerjaanOrtu: '', noKk: '', kontakWali: '', alamat: '',
  jenjang: '', kelas: '', asalSekolahSebelumnya: '', sekolahSekarang: '', riwayatTahfidz: '',
};
type Data = typeof KOSONG;
type Nama = keyof Data;
const KUNCI_DRAF = 'daftar-santri';
const rapikanData = (d: Data): Data => ({
  ...d, namaLengkap: rapikanNamaOrang(d.namaLengkap), namaAyah: rapikanNamaOrang(d.namaAyah), namaIbu: rapikanNamaOrang(d.namaIbu), tempatLahir: rapikanNamaTempat(d.tempatLahir),
});

const KELAMIN = [{ nilai: 'IKHWAN', label: 'Laki-laki' }, { nilai: 'AKHWAT', label: 'Perempuan' }];
const KEADAAN = [
  { nilai: 'REGULER', label: 'Orang tua lengkap' }, { nilai: 'YATIM', label: 'Yatim', ket: 'Ayah sudah wafat' },
  { nilai: 'PIATU', label: 'Piatu', ket: 'Ibu sudah wafat' }, { nilai: 'YATIM_PIATU', label: 'Yatim piatu', ket: 'Keduanya sudah wafat' },
  { nilai: 'DHUAFA', label: 'Dhuafa', ket: 'Orang tua lengkap, keluarga kurang mampu' },
];
const JENJANG = [{ nilai: 'SMP', label: 'SMP' }, { nilai: 'SMA', label: 'SMA' }, { nilai: 'SMK', label: 'SMK' }];
const kelasUntuk = (jenjang: string) => (jenjang === 'SMP' ? ['7', '8', '9'] : ['10', '11', '12']).map(k => ({ nilai: k, label: `Kelas ${k}` }));

/** Isi tiap bagian pada langkah Periksa, sekaligus jalan pintas untuk mengubahnya. */
const RINGKAS: { langkah: IdLangkahDaftar; judul: string; baris: [string, Nama][] }[] = [
  { langkah: 1, judul: 'Calon santri', baris: [['Nama lengkap', 'namaLengkap'], ['Nama panggilan', 'namaPanggilan'], ['Jenis kelamin', 'jenisKelamin'], ['NIK', 'nik'], ['NISN', 'nisn'], ['Tempat lahir', 'tempatLahir'], ['Tanggal lahir', 'tanggalLahir']] },
  { langkah: 2, judul: 'Keluarga', baris: [['Keadaan orang tua', 'statusSosial'], ['Nama ayah', 'namaAyah'], ['Nama ibu', 'namaIbu'], ['Pekerjaan', 'pekerjaanOrtu'], ['Nomor KK', 'noKk'], ['WhatsApp wali', 'kontakWali'], ['Alamat', 'alamat']] },
  { langkah: 3, judul: 'Sekolah', baris: [['Jenjang', 'jenjang'], ['Kelas', 'kelas'], ['Sekolah asal', 'asalSekolahSebelumnya'], ['Sekolah tujuan', 'sekolahSekarang'], ['Hafalan', 'riwayatTahfidz']] },
];
const tampilkan = (n: Nama, v: string): string => {
  if (n === 'jenisKelamin') return KELAMIN.find(o => o.nilai === v)?.label ?? v;
  if (n === 'statusSosial') return KEADAAN.find(o => o.nilai === v)?.label ?? v;
  if (n === 'nik' || n === 'noKk') return formatNikDisplay(v);
  if (n === 'tanggalLahir') return formatDateIndonesian(v);
  return v;
};

function Progres({ aktif, tertinggi, onBuka }: { aktif: IdLangkahDaftar; tertinggi: number; onBuka: (id: IdLangkahDaftar) => void }) {
  return (
    <>
      <div className="lg:hidden">
        <p className="text-sm font-bold text-bq-redup">Langkah {aktif} dari {LANGKAH_DAFTAR.length}</p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">
          {LANGKAH_DAFTAR.map(l => <span key={l.id} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${l.id <= aktif ? 'bg-bq-hijau' : 'bg-bq-garis'}`} />)}
        </div>
      </div>
      <ol className="hidden lg:block">
        {LANGKAH_DAFTAR.map((l, i) => {
          const selesai = l.id < aktif || (l.id !== aktif && l.id <= tertinggi);
          return (
            <li key={l.id} className="relative pb-5 last:pb-0">
              {i < LANGKAH_DAFTAR.length - 1 && <span aria-hidden="true" className={`absolute left-[15px] top-8 h-full w-0.5 ${l.id < aktif ? 'bg-bq-hijau' : 'bg-bq-garis'}`} />}
              <button type="button" disabled={l.id > tertinggi} onClick={() => onBuka(l.id)} aria-current={l.id === aktif ? 'step' : undefined}
                className="relative flex items-center gap-3 rounded-xl text-left disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
                <span aria-hidden="true" className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-extrabold ${
                  l.id === aktif ? 'border-bq-hijau bg-bq-surface text-bq-hijau' : selesai ? 'border-bq-tombol bg-bq-tombol text-white' : 'border-bq-garis bg-bq-bg text-bq-redup'}`}>
                  {selesai ? <Check size={16} weight="bold" /> : l.id}
                </span>
                <span className={l.id === aktif ? 'font-bold' : 'text-bq-redup'}>{l.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** Formulir publik calon santri: lima langkah, draf tersimpan di perangkat, berkas boleh menyusul. */
export function FormDaftar({ tahunMasuk }: { tahunMasuk: number }) {
  const router = useRouter();
  const [data, setData] = useState<Data>(KOSONG);
  const [berkas, setBerkas] = useState<BerkasTerpilih>({});
  const [setuju, setSetuju] = useState(false);
  const [izin, setIzin] = useState({ izinNama: false, izinFoto: false });
  const [situsWeb, setSitusWeb] = useState('');
  const [aktif, setAktif] = useState<IdLangkahDaftar>(1);
  const [tertinggi, setTertinggi] = useState(1);
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [galatUmum, setGalatUmum] = useState<string | null>(null);
  const [kirim, setKirim] = useState<{ teks: string; persen: number } | null>(null);
  const [dipulihkan, setDipulihkan] = useState(false);
  const judul = useRef<HTMLHeadingElement>(null);
  const siap = useRef(false);

  useEffect(() => {
    const d = bacaDraf<Partial<Data>>(KUNCI_DRAF);
    if (d && Object.values(d.isi).some(Boolean)) { setData({ ...KOSONG, ...d.isi }); setDipulihkan(true); }
    siap.current = true;
  }, []);
  useEffect(() => {
    if (!siap.current || kirim) return;
    const t = setTimeout(() => { if (Object.values(data).some(Boolean)) simpanDraf(KUNCI_DRAF, data); }, 400);
    return () => clearTimeout(t);
  }, [data, kirim]);

  const buka = (id: IdLangkahDaftar) => {
    setAktif(id);
    setTertinggi(t => Math.max(t, id));
    setGalatUmum(null);
    window.scrollTo({ top: 0 });
    setTimeout(() => judul.current?.focus({ preventScroll: true }), 0);
  };
  const tunjukkan = (g: Record<string, string>) => {
    setGalat(g);
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[name="${Object.keys(g)[0]}"]`);
      (el?.closest('fieldset') ?? el)?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
    }, 0);
  };
  const lanjut = () => {
    // Menekan Enter tidak memicu onBlur, jadi penulisan nama dirapikan lagi di sini.
    const rapi = rapikanData(data);
    setData(rapi);
    const g = galatLangkah(aktif, rapi);
    if (Object.keys(g).length) { tunjukkan(g); return; }
    setGalat({});
    buka((aktif + 1) as IdLangkahDaftar);
  };

  const ubah = (n: Nama) => (v: string) => {
    setData(d => ({ ...d, [n]: v, ...(n === 'jenjang' && v !== d.jenjang ? { kelas: '' } : {}) }));
    setGalat(({ [n]: _dibuang, ...sisa }) => sisa);
  };
  const rapikan = () => setData(rapikanData);
  const p = (n: Nama) => ({ nama: n, nilai: data[n], onUbah: ubah(n), galat: galat[n] });

  const kirimForm = async () => {
    if (!setuju) { tunjukkan({ setuju: 'Centang pernyataan ini untuk mengirim' }); return; }
    setGalatUmum(null);
    setKirim({ teks: 'Menyimpan data…', persen: 5 });
    let hasil: { nomor: string; token: string };
    try {
      const res = await fetch('/api/pendaftaranbq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, ...izin, setuju, situsWeb }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setKirim(null);
        const langkah = json.fields ? langkahGalat(json.fields) : null;
        if (langkah) { buka(langkah); tunjukkan(json.fields); }
        setGalatUmum(json.error === 'Validasi gagal' ? 'Ada isian yang perlu diperbaiki.' : json.error || 'Pendaftaran gagal dikirim. Coba lagi.');
        return;
      }
      hasil = json.data;
    } catch {
      setKirim(null);
      setGalatUmum('Tidak ada koneksi. Isian Anda aman di perangkat ini, coba kirim lagi saat internet tersambung.');
      return;
    }
    // Data sudah tersimpan: simpan jalan kembali dulu, baru unggah berkas.
    simpanBukti({ token: hasil.token, nomor: hasil.nomor, nama: data.namaLengkap });
    hapusDraf(KUNCI_DRAF);
    const daftar = Object.entries(berkas) as [KategoriDaftar, File][];
    const gagal: string[] = [];
    for (const [i, [kategori, file]] of daftar.entries()) {
      setKirim({ teks: `Mengunggah ${labelBerkasDaftar(kategori).toLowerCase()} (${i + 1} dari ${daftar.length})…`, persen: 10 + (i / daftar.length) * 85 });
      try { await unggahBerkas(hasil.token, kategori, file); } catch { gagal.push(kategori); }
    }
    setKirim({ teks: 'Menyiapkan tanda bukti…', persen: 100 });
    router.replace(`/pendaftaranbq/${hasil.token}${gagal.length ? `?gagal=${gagal.length}` : ''}`);
  };

  if (kirim) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div role="status" className={`w-full max-w-md p-8 text-center ${kelasKertas}`}>
          <CircleNotch size={36} weight="bold" className="mx-auto animate-spin text-bq-hijau" aria-hidden="true" />
          <p className="mt-4 text-lg font-extrabold">{kirim.teks}</p>
          <p className="mt-1 text-sm text-bq-redup">Jangan tutup halaman ini dulu.</p>
          <div aria-hidden="true" className="mt-5 h-2 overflow-hidden rounded-full bg-bq-garis">
            <div className="h-full rounded-full bg-bq-hijau transition-[width] duration-500" style={{ width: `${kirim.persen}%` }} />
          </div>
        </div>
      </div>
    );
  }

  const info = LANGKAH_DAFTAR[aktif - 1];
  const adaBerkas = BERKAS_DAFTAR.filter(b => berkas[b.kategori]);
  return (
    <div className="grid flex-1 content-start gap-6 pb-28 pt-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12 lg:pb-10 lg:pt-10">
      <aside className="lg:sticky lg:top-10 lg:self-start">
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight lg:text-3xl">Pendaftaran santri baru</h1>
        <p className="mb-5 mt-1 text-bq-redup lg:mb-8">Tahun ajaran {tahunAjaran(tahunMasuk)}</p>
        <Progres aktif={aktif} tertinggi={tertinggi} onBuka={id => { setGalat({}); buka(id); }} />
      </aside>

      <div className="min-w-0 space-y-4">
        {aktif === 1 && <BuktiTersimpan />}
        {dipulihkan && aktif === 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm dark:border-sky-900/60 dark:bg-sky-950/40">
            <span>Isian Anda sebelumnya sudah dipulihkan. Foto berkas perlu dipilih lagi.</span>
            <button type="button" onClick={() => { setData(KOSONG); hapusDraf(KUNCI_DRAF); setDipulihkan(false); setTertinggi(1); }} className="min-h-9 font-bold text-bq-biru underline">Mulai dari awal</button>
          </div>
        )}
        {galatUmum && <PesanGalat pesan={galatUmum} />}

        <form noValidate onSubmit={e => { e.preventDefault(); if (aktif === 5) kirimForm(); else lanjut(); }} className={`p-5 sm:p-8 ${kelasKertas}`}>
          <h2 ref={judul} tabIndex={-1} className="mb-6 text-xl font-extrabold tracking-tight outline-none sm:text-2xl">{info.judul}</h2>

          {aktif === 1 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Isian {...p('namaLengkap')} label="Nama lengkap calon santri" petunjuk="Sesuai akta kelahiran" className="sm:col-span-2" onBlur={rapikan} autoComplete="off" />
              <Isian {...p('namaPanggilan')} label="Nama panggilan" opsional autoComplete="off" />
              <Pilihan {...p('jenisKelamin')} label="Jenis kelamin" opsi={KELAMIN} />
              <Isian {...p('nik')} label="NIK" nilai={formatNikDisplay(data.nik)} onUbah={v => ubah('nik')(cleanNumericInput(v, 16))} inputMode="numeric" petunjuk="16 angka, ada di kartu keluarga" autoComplete="off" />
              <Isian {...p('nisn')} label="NISN" onUbah={v => ubah('nisn')(cleanNumericInput(v, 10))} inputMode="numeric" opsional petunjuk="10 angka, ada di rapor" autoComplete="off" />
              <Isian {...p('tempatLahir')} label="Tempat lahir" onBlur={rapikan} autoComplete="off" />
              <IsianTanggal {...p('tanggalLahir')} label="Tanggal lahir" />
            </div>
          )}
          {aktif === 2 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Pilihan {...p('statusSosial')} label="Keadaan orang tua" opsi={KEADAAN} kolom="grid-cols-1 sm:grid-cols-2" className="sm:col-span-2" />
              <Isian {...p('namaAyah')} label="Nama ayah" opsional onBlur={rapikan} autoComplete="off" />
              <Isian {...p('namaIbu')} label="Nama ibu" opsional onBlur={rapikan} autoComplete="off" />
              <Isian {...p('kontakWali')} label="Nomor WhatsApp wali" type="tel" inputMode="tel" autoComplete="tel" petunjuk="Dipakai panitia untuk menghubungi Anda" />
              <Isian {...p('pekerjaanOrtu')} label="Pekerjaan orang tua atau wali" opsional autoComplete="off" />
              <Isian {...p('noKk')} label="Nomor kartu keluarga" nilai={formatNikDisplay(data.noKk)} onUbah={v => ubah('noKk')(cleanNumericInput(v, 16))} inputMode="numeric" opsional petunjuk="16 angka" className="sm:col-span-2" autoComplete="off" />
              <Isian {...p('alamat')} label="Alamat rumah" baris={3} petunjuk="Jalan, RT/RW, desa, kecamatan, kota" className="sm:col-span-2" autoComplete="street-address" />
            </div>
          )}
          {aktif === 3 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Pilihan {...p('jenjang')} label="Jenjang yang akan ditempuh" opsi={JENJANG} kolom="grid-cols-3" className="sm:col-span-2" />
              {data.jenjang && <Pilihan {...p('kelas')} label="Masuk ke kelas" opsi={kelasUntuk(data.jenjang)} kolom="grid-cols-3" className="sm:col-span-2" />}
              <Isian {...p('asalSekolahSebelumnya')} label="Sekolah asal" petunjuk="Sekolah terakhir atau yang sekarang" autoComplete="off" />
              <Isian {...p('sekolahSekarang')} label="Sekolah tujuan" opsional petunjuk="Bila sudah tahu" autoComplete="off" />
              <Isian {...p('riwayatTahfidz')} label="Hafalan Al-Qur'an" opsional petunjuk="Contoh: juz 30 dan surah Al-Mulk" className="sm:col-span-2" autoComplete="off" />
            </div>
          )}
          {aktif === 4 && <PilihBerkas berkas={berkas} onUbah={setBerkas} />}
          {aktif === 5 && (
            <div className="space-y-7">
              {RINGKAS.map(r => (
                <section key={r.langkah} aria-labelledby={`periksa-${r.langkah}`}>
                  <div className="flex items-center justify-between border-b border-bq-garis pb-1">
                    <h3 id={`periksa-${r.langkah}`} className="font-extrabold">{r.judul}</h3>
                    <button type="button" onClick={() => buka(r.langkah)} className="min-h-11 px-2 text-sm font-bold text-bq-biru hover:underline">Ubah<span className="sr-only"> {r.judul.toLowerCase()}</span></button>
                  </div>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[10rem_1fr]">
                    {r.baris.filter(([, n]) => data[n]).map(([label, n]) => (
                      <div key={n} className="sm:contents"><dt className="text-sm text-bq-redup sm:pt-0.5">{label}</dt><dd className="break-words font-semibold">{tampilkan(n, data[n])}</dd></div>
                    ))}
                  </dl>
                </section>
              ))}
              <section aria-labelledby="periksa-berkas">
                <div className="flex items-center justify-between border-b border-bq-garis pb-1">
                  <h3 id="periksa-berkas" className="font-extrabold">Berkas</h3>
                  <button type="button" onClick={() => buka(4)} className="min-h-11 px-2 text-sm font-bold text-bq-biru hover:underline">Ubah<span className="sr-only"> berkas</span></button>
                </div>
                <p className="mt-3">{adaBerkas.length === 0
                  ? 'Belum ada berkas. Anda tetap bisa mengirim dan menyusulkannya lewat tautan tanda bukti.'
                  : `${adaBerkas.map(b => b.label).join(', ')}.`}</p>
              </section>
              <fieldset aria-describedby="ket-izin">
                <legend className="font-extrabold">Kalau nanti diterima, bolehkah tampil di website?</legend>
                <p id="ket-izin" className="mt-1 text-sm text-bq-redup">Misalnya di berita kegiatan atau prestasi. Boleh dikosongkan, tidak memengaruhi penerimaan, dan bisa dicabut kapan saja lewat panitia.</p>
                {([['izinNama', 'Nama anak saya boleh ditampilkan.'], ['izinFoto', 'Foto anak saya boleh ditampilkan.']] as const).map(([k, teks]) => (
                  <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 pt-2">
                    <input type="checkbox" name={k} checked={izin[k]} onChange={e => setIzin(i => ({ ...i, [k]: e.target.checked }))} className="h-5 w-5 shrink-0 accent-bq-tombol" />
                    <span>{teks}</span>
                  </label>
                ))}
              </fieldset>
              <div>
                <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${galat.setuju ? 'border-rose-400' : 'border-bq-garis'}`}>
                  <input type="checkbox" name="setuju" checked={setuju} onChange={e => { setSetuju(e.target.checked); setGalat({}); }} className="mt-0.5 h-5 w-5 shrink-0 accent-bq-tombol" />
                  <span>Data di atas benar, dan saya mengizinkan Baitul Qowwam menyimpannya beserta berkasnya untuk keperluan pendaftaran santri.</span>
                </label>
                {galat.setuju && <p role="alert" className="mt-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat.setuju}</p>}
              </div>
              {/* Umpan robot: tidak terlihat dan tidak bisa difokus manusia. */}
              <input type="text" name="situsWeb" value={situsWeb} onChange={e => setSitusWeb(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            </div>
          )}

          <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-bq-garis bg-bq-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:mt-9 lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            {aktif > 1 && (
              <button type="button" onClick={() => { setGalat({}); buka((aktif - 1) as IdLangkahDaftar); }}
                className="tekan h-12 rounded-2xl border border-bq-garis px-5 font-bold hover:border-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">Kembali</button>
            )}
            <TombolUtama type="submit" className="h-12 min-w-0 flex-1 px-4 text-base lg:flex-none lg:px-8">
              {aktif === 5 ? 'Kirim pendaftaran' : aktif === 4 && adaBerkas.length === 0 ? 'Lewati, susulkan nanti' : 'Lanjut'}
            </TombolUtama>
          </div>
        </form>
      </div>
    </div>
  );
}
