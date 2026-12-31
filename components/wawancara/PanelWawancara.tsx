'use client';
import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarBlank, Check, CheckCircle, Copy, PencilSimpleLine, WhatsappLogo } from '@phosphor-icons/react';
import { kelasKartu } from '@/components/ui/Kartu';
import { kelasField } from '@/components/ui/kelas';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasTombolLembut, kelasTombolUtama, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { GalatKirim, kirimApi, pesanGalat } from '@/components/pendaftaran/kirim';
import { pesanFormulirWawancara, pesanJadwalWawancara, tautanWa } from '@/lib/pendaftaran/pesan';
import { tanggalWib } from '@/lib/pendaftaran/status';
import { akhirPekan, labelJadwal, pecahJadwal, timWawancara, type RingkasWawancara } from '@/lib/wawancara/jadwal';
import { labelNilai, PENILAIAN, type Nilai } from '@/lib/wawancara/nilai';

export type RingkasPanel = RingkasWawancara & { tempat: string | null; nilai: Nilai; adaCatatan: boolean };
type Dialog = 'jadwal' | 'pesan' | 'bantu' | null;
/** Tempat wawancara biasanya sama untuk semua calon, jadi diingat di perangkat ini. */
const KUNCI_TEMPAT = 'bq_tempat_wawancara';
const rupiah = (n: number) => `Rp${new Intl.NumberFormat('id-ID').format(n)}`;

/** Hasil wawancara dalam empat baris, dibaca sebelum memutuskan. */
export function RingkasanHasil({ nilai }: { nilai: Nilai }) {
  return (
    <dl className="space-y-2.5">
      {PENILAIAN.map(p => {
        const i = nilai[p.kunci];
        return (
          <div key={p.kunci}>
            <dt className="text-xs text-bq-redup">{p.judul}</dt>
            <dd className="text-sm"><b>{labelNilai(p.kunci, i?.pilihan)}{i?.rupiah ? `, sanggup ${rupiah(i.rupiah)} per bulan` : ''}</b>{i?.alasan && <span className="block break-words">{i.alasan}</span>}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Keadaan wawancara di halaman calon: formulir, jadwal, pesan ke wali, dan hasilnya. */
export function PanelWawancara({ santriId, nama, nomor, wa, w, masihCalon, timLain }: {
  santriId: string; nama: string; nomor: string; wa: string | null; w: RingkasPanel | null; masihCalon: boolean; timLain: Record<'pengurus' | 'petugas', string[]>;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const awal = pecahJadwal(w?.jadwalAt);
  const [isi, setIsi] = useState({ tanggal: awal.tanggal, jam: awal.jam, tempat: w?.tempat ?? '', pengurus: w?.pengurus ?? '', petugas: w?.petugas ?? '' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ url: string; teks: string } | null>(null);
  const [tautan, setTautan] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const lengkap = !!w?.ortuDikirimAt && !!w.anakDikirimAt;

  useEffect(() => {
    if (w?.tempat) return;
    try { const t = localStorage.getItem(KUNCI_TEMPAT); if (t) setIsi(i => ({ ...i, tempat: i.tempat || t })); } catch { /* abaikan */ }
  }, [w?.tempat]);

  if (!masihCalon && !w) return null;

  const siapkanPesan = async (susun: (url: string) => string) => {
    setPesan(null); setTersalin(false); setGalat(null); setDialog('pesan');
    try {
      const { token } = await kirimApi<{ token: string }>(`/api/pendaftaran/${santriId}/tautan`, 'POST');
      const url = `${window.location.origin}/pendaftaranbq/${token}/wawancara`;
      setPesan({ url, teks: susun(url) });
    } catch (e) { setGalat(pesanGalat(e)); }
  };
  /** Untuk keluarga yang mengisi di kertas, lewat telepon, atau datang langsung. */
  const bantuIsi = async () => {
    setTautan(null); setGalat(null); setDialog('bantu');
    try {
      const { token } = await kirimApi<{ token: string }>(`/api/pendaftaran/${santriId}/tautan`, 'POST');
      setTautan(`/pendaftaranbq/${token}/wawancara`);
    } catch (e) { setGalat(pesanGalat(e)); }
  };
  const simpanJadwal = async () => {
    if (sibuk) return;
    setSibuk(true); setGalat(null); setFields({});
    try {
      const d = await kirimApi<{ jadwalAt: string; tempat: string; pengurus: string; petugas: string }>(`/api/pendaftaran/${santriId}/wawancara/jadwal`, 'PUT', isi);
      try { localStorage.setItem(KUNCI_TEMPAT, d.tempat); } catch { /* abaikan */ }
      router.refresh();
      await siapkanPesan(url => pesanJadwalWawancara({ nama, nomor, url, jadwal: labelJadwal(d.jadwalAt), tempat: d.tempat, tim: timWawancara(d), lengkap }));
    } catch (e) {
      if (e instanceof GalatKirim) setFields(e.fields);
      setGalat(pesanGalat(e));
    } finally { setSibuk(false); }
  };
  const tutup = () => {
    if (sibuk) return;
    // Formulirnya diisi di tab lain, jadi keadaannya dimuat ulang saat kembali ke sini.
    if (dialog === 'bantu') router.refresh();
    setDialog(null); setGalat(null);
  };
  const kolom = (n: 'tanggal' | 'jam' | 'tempat' | 'pengurus' | 'petugas', label: string, rest: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={n === 'tempat' ? 'col-span-2' : 'min-w-0'}>
      <label htmlFor={`jadwal-${n}`} className="text-sm font-bold">{label}</label>
      <input id={`jadwal-${n}`} name={n} value={isi[n]} onChange={e => { setIsi(i => ({ ...i, [n]: e.target.value })); setFields({}); }} aria-invalid={!!fields[n] || undefined}
        aria-describedby={fields[n] ? `jadwal-${n}-galat` : undefined} className={`${kelasField(fields[n])} mt-1.5 min-w-0`} {...rest} />
      {fields[n] && <p id={`jadwal-${n}-galat`} role="alert" className="mt-1 text-sm font-semibold text-rose-600 dark:text-rose-400">{fields[n]}</p>}
    </div>
  );

  return (
    <section aria-labelledby="judul-panel-wawancara" className={kelasKartu('biasa', 'space-y-3 p-4 sm:p-5')}>
      <h2 id="judul-panel-wawancara" className="flex items-center gap-2 text-base font-extrabold">
        {w?.selesaiAt && <CheckCircle size={22} weight="fill" className="text-bq-hijau" aria-hidden="true" />}{w?.selesaiAt ? 'Wawancara selesai' : 'Wawancara'}
      </h2>
      {w?.selesaiAt ? <RingkasanHasil nilai={w.nilai} /> : (
        <dl className="space-y-1.5 text-sm">
          {([['Formulir orang tua', w?.ortuDikirimAt], ['Formulir calon santri', w?.anakDikirimAt]] as const).map(([l, v]) => (
            <div key={l} className="flex justify-between gap-3"><dt className="text-bq-redup">{l}</dt><dd className="text-right font-semibold">{v ? tanggalWib(v) : 'Belum'}</dd></div>
          ))}
          <div className="border-t border-bq-garis pt-2"><dt className="text-bq-redup">Jadwal</dt><dd className="font-semibold">{w?.jadwalAt ? <>{labelJadwal(w.jadwalAt)}<span className="block font-normal">{w.tempat}</span>{w.pengurus && <span className="block font-normal">Pengurus: {w.pengurus}</span>}{w.petugas && <span className="block font-normal">Petugas: {w.petugas}</span>}</> : 'Belum diatur'}</dd></div>
        </dl>
      )}
      <div className="grid gap-2">
        <Link href={`/pendaftaran/${santriId}/wawancara`} className={w?.selesaiAt || !masihCalon ? kelasTombolLembut : kelasTombolUtama}>
          {w?.selesaiAt || !masihCalon ? 'Lihat wawancara' : w?.adaCatatan ? 'Lanjutkan wawancara' : 'Mulai wawancara'}
        </Link>
        {masihCalon && !w?.selesaiAt && (
          <>
            <TombolLembut ikon={CalendarBlank} onClick={() => { setGalat(null); setFields({}); setDialog('jadwal'); }}>{w?.jadwalAt ? 'Ubah atau kirim jadwal' : 'Atur jadwal'}</TombolLembut>
            {!lengkap && <TombolLembut ikon={WhatsappLogo} onClick={() => siapkanPesan(url => pesanFormulirWawancara({ nama, nomor, url }))}>Minta isi formulir</TombolLembut>}
            {!lengkap && <TombolLembut ikon={PencilSimpleLine} onClick={bantuIsi}>Bantu isikan</TombolLembut>}
          </>
        )}
      </div>

      <LembarBawah buka={dialog === 'jadwal'} onTutup={tutup} judul="Jadwal wawancara">
        <form noValidate className="grid grid-cols-2 gap-4" onSubmit={e => { e.preventDefault(); simpanJadwal(); }}>
          {kolom('tanggal', 'Tanggal', { type: 'date' })}
          {kolom('jam', 'Jam (WIB)', { type: 'time' })}
          {isi.tanggal && !akhirPekan(isi.tanggal) && <p role="status" className="col-span-2 -mt-2 text-sm font-semibold text-orange-800 dark:text-orange-200">Tanggal ini bukan Sabtu atau Minggu.</p>}
          {kolom('tempat', 'Tempat', { type: 'text', maxLength: 150, autoComplete: 'off' })}
          {(['pengurus', 'petugas'] as const).map(k => (
            <Fragment key={k}>
              {kolom(k, k === 'pengurus' ? 'Pengurus' : 'Petugas', { type: 'text', maxLength: 80, autoComplete: 'off', list: `daftar-${k}` })}
              <datalist id={`daftar-${k}`}>{timLain[k].map(p => <option key={p} value={p} />)}</datalist>
            </Fragment>
          ))}
          <p className="col-span-2 text-sm text-bq-redup">Pengurus bertanya kepada orang tua, petugas menemani anak dan mencatat. Jadwal ini juga tampil di tautan keluarga. Setelah disimpan, pesan WhatsApp-nya sudah tertulis dan tinggal dikirim.</p>
          {galat && <div className="col-span-2"><PesanGalat pesan={galat} /></div>}
          <TombolUtama type="submit" aria-disabled={sibuk} className="col-span-2">{sibuk ? 'Menyimpan…' : 'Simpan jadwal'}</TombolUtama>
        </form>
      </LembarBawah>

      <LembarBawah buka={dialog === 'bantu'} onTutup={tutup} judul="Bantu isikan formulir">
        <div className="space-y-4">
          <p className="text-sm text-bq-redup">Untuk keluarga yang mengisi di kertas, menelepon, atau datang langsung. Kalau ada jawaban yang masih kosong, tidak usah dipaksakan. Tanyakan dan catat langsung saat wawancara.</p>
          {galat ? <PesanGalat pesan={galat} /> : !tautan ? <p role="status" className="text-sm text-bq-redup">Menyiapkan formulir…</p> : (
            <div className="grid gap-2">
              {([['ortu', 'Bagian orang tua', w?.ortuDikirimAt], ['anak', 'Bagian calon santri', w?.anakDikirimAt]] as const).filter(([, , sudah]) => !sudah).map(([bagian, label]) => (
                <a key={bagian} href={`${tautan}/${bagian}`} target="_blank" rel="noopener" className={kelasTombolLembut}>{label}</a>
              ))}
            </div>
          )}
        </div>
      </LembarBawah>

      <LembarBawah buka={dialog === 'pesan'} onTutup={tutup} judul="Pesan untuk wali">
        <div className="space-y-4">
          {pesan ? <p className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border border-bq-garis p-3 text-sm">{pesan.teks}</p>
            : !galat && <p role="status" className="rounded-2xl border border-bq-garis p-3 text-sm text-bq-redup">Menyiapkan pesan…</p>}
          {galat && <PesanGalat pesan={galat} />}
          {pesan && (
            <div className="grid gap-2">
              {wa ? <a href={tautanWa(wa, pesan.teks)} target="_blank" rel="noopener noreferrer" className={kelasTombolUtama}><WhatsappLogo size={20} weight="fill" aria-hidden="true" /> Buka di WhatsApp</a>
                : <p className="text-sm text-bq-redup">Nomor WhatsApp wali belum ada. Salin pesannya lalu kirim sendiri.</p>}
              <TombolLembut ikon={tersalin ? Check : Copy} onClick={async () => {
                try { await navigator.clipboard.writeText(pesan.teks); setTersalin(true); } catch { window.prompt('Salin tautan ini:', pesan.url); }
              }}>{tersalin ? 'Tersalin' : 'Salin pesan'}</TombolLembut>
            </div>
          )}
        </div>
      </LembarBawah>
    </section>
  );
}
