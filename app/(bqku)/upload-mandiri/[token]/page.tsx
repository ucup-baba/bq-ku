'use client';
import { useCallback, useEffect, useId, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle, CircleNotch, UploadSimple, WarningCircle } from '@phosphor-icons/react';
import { BingkaiPublik, kelasKertas } from '@/components/pendaftaran/Bingkai';
import { DocumentPreviewModal } from '@/components/ui/DocumentPreviewModal';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { BERKAS_DAFTAR, TERIMA_BERKAS } from '@/lib/pendaftaran/berkas';
import { siapkanBerkas } from '@/lib/pendaftaran/unggah';

type Dok = { kategori: string; statusVerifikasi: string; fileUrl: string };
type InfoSantri = { namaLengkap: string; jenjang: string; kelas: string; fotoProfilUrl?: string | null; documents: Dok[] };
type Jenis = (typeof BERKAS_DAFTAR)[number];

const DAFTAR = BERKAS_DAFTAR.filter(b => b.kategori !== 'PAS_FOTO');
const perluGanti = (d?: Dok) => d?.statusVerifikasi === 'NEED_FIX' || d?.statusVerifikasi === 'REJECTED';

function Baris({ b, dok, sibuk, terkunci, onPilih, onLihat }: {
  b: Jenis; dok?: Dok; sibuk: boolean; terkunci: boolean; onPilih: (f: File) => void; onLihat: () => void;
}) {
  const id = useId();
  const beres = !!dok && !perluGanti(dok);
  const Ikon = beres ? CheckCircle : dok ? WarningCircle : UploadSimple;
  return (
    <li className="flex items-center gap-3 py-3.5">
      <Ikon size={24} weight={dok ? 'fill' : 'regular'} aria-hidden="true" className={`shrink-0 ${beres ? 'text-bq-hijau' : dok ? 'text-bq-jingga' : 'text-bq-redup'}`} />
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug">{b.label}</p>
        <p className="text-sm text-bq-redup">{beres ? 'Sudah terkirim' : dok ? 'Perlu diganti' : b.wajib ? b.petunjuk : 'Bila punya'}</p>
        {dok?.fileUrl && <button type="button" onClick={onLihat} className="-ml-1 min-h-9 px-1 text-sm font-bold text-bq-biru hover:underline">Lihat<span className="sr-only"> {b.label}</span></button>}
      </div>
      <label htmlFor={id} className={`tekan inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-4 text-sm font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru ${terkunci ? 'pointer-events-none opacity-60' : ''} ${
        !beres && b.wajib ? 'border-[#0E9F54] bg-[#0E9F54] text-white' : 'border-bq-garis bg-bq-surface hover:border-bq-hijau'}`}>
        {sibuk && <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />}
        {sibuk ? 'Memeriksa…' : dok ? 'Ganti' : 'Unggah'}<span className="sr-only"> {b.label}</span>
        <input id={id} type="file" accept={TERIMA_BERKAS} disabled={terkunci} className="sr-only"
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPilih(f); }} />
      </label>
    </li>
  );
}

/** Tautan unggah berkas untuk wali santri (tanpa login); pemeriksaannya di /api/upload-mandiri. */
export default function UploadMandiriPage() {
  const token = useParams()?.token as string;
  const [santri, setSantri] = useState<InfoSantri | null>(null);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [pesan, setPesan] = useState<{ jenis: 'beres' | 'galat'; teks: string } | null>(null);
  const [lihat, setLihat] = useState<{ judul: string; url: string } | null>(null);

  const muat = useCallback(async () => {
    try {
      const res = await fetch(`/api/upload-mandiri?token=${encodeURIComponent(token)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setSantri(json.santri);
    } catch (e) {
      setGalatMuat(e instanceof Error && !(e instanceof TypeError) && e.message ? e.message : 'Tidak dapat terhubung ke server. Muat ulang halaman ini.');
    }
  }, [token]);
  useEffect(() => { if (token) muat(); }, [token, muat]);

  const unggah = async (b: Jenis, file: File) => {
    setSibuk(b.kategori); setPesan(null);
    try {
      // Dikecilkan dulu di HP: server menolak kiriman di atas 4,5 MB.
      const siap = await siapkanBerkas(file);
      const form = new FormData();
      form.append('token', token);
      form.append('kategori', b.kategori);
      form.append('file', siap);
      const res = await fetch('/api/upload-mandiri', { method: 'POST', body: form });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || (res.status === 413 ? 'Berkas terlalu besar. Kirim fotonya, bukan PDF, atau perkecil PDF-nya di bawah 4 MB.' : 'Berkas gagal diunggah. Coba lagi.'));
      setPesan({ jenis: 'beres', teks: `${b.label} sudah terkirim.` });
      await muat();
    } catch (e) {
      setPesan({ jenis: 'galat', teks: e instanceof TypeError ? 'Tidak ada koneksi. Periksa internet lalu coba lagi.' : (e as Error).message });
    } finally { setSibuk(null); }
  };

  if (galatMuat && !santri) {
    return (
      <BingkaiPublik>
        <div className="flex flex-1 flex-col justify-center py-16">
          <h1 className="text-3xl font-extrabold tracking-tight">Tautan tidak bisa dibuka</h1>
          <p className="mt-3 max-w-md text-bq-redup">{galatMuat}</p>
        </div>
      </BingkaiPublik>
    );
  }
  if (!santri) {
    return <BingkaiPublik><div role="status" className="flex flex-1 items-center justify-center gap-3 text-bq-redup"><CircleNotch size={24} weight="bold" className="animate-spin" aria-hidden="true" /> Memuat…</div></BingkaiPublik>;
  }

  const cari = (k: string) => santri.documents.find(d => d.kategori === k);
  const wajib = DAFTAR.filter(b => b.wajib);
  const beres = wajib.filter(b => cari(b.kategori) && !perluGanti(cari(b.kategori))).length;
  const daftar = (isi: Jenis[]) => (
    <ul className="mt-1 divide-y divide-bq-garis">
      {isi.map(b => {
        const dok = cari(b.kategori);
        return <Baris key={b.kategori} b={b} dok={dok} sibuk={sibuk === b.kategori} terkunci={sibuk !== null} onPilih={f => unggah(b, f)} onLihat={() => dok && setLihat({ judul: b.label, url: dok.fileUrl })} />;
      })}
    </ul>
  );
  return (
    <BingkaiPublik className="max-w-2xl">
      <div className="space-y-6 py-8">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {santri.fotoProfilUrl && <img src={santri.fotoProfilUrl} alt="" className="h-20 w-16 shrink-0 rounded-xl border border-bq-garis object-cover" />}
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">Berkas {santri.namaLengkap}</h1>
            <p className="mt-1 text-bq-redup">{santri.jenjang === 'ALUMNI' ? 'Alumni' : `${santri.jenjang} kelas ${santri.kelas}`}</p>
          </div>
        </div>
        <div>
          <p className="font-bold">{beres === wajib.length ? 'Semua berkas wajib sudah terkirim. Terima kasih.' : `${beres} dari ${wajib.length} berkas wajib sudah terkirim`}</p>
          <div aria-hidden="true" className="mt-2 flex gap-1.5">{wajib.map((b, i) => <span key={b.kategori} className={`h-1.5 flex-1 rounded-full ${i < beres ? 'bg-bq-hijau' : 'bg-bq-garis'}`} />)}</div>
        </div>
        <div aria-live="polite">
          {pesan?.jenis === 'beres' && <p className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100"><CheckCircle size={18} weight="fill" aria-hidden="true" className="shrink-0" /> {pesan.teks}</p>}
          {pesan?.jenis === 'galat' && <PesanGalat pesan={pesan.teks} />}
        </div>
        <div className={`space-y-7 p-5 sm:p-7 ${kelasKertas}`}>
          <section aria-labelledby="wajib"><h2 id="wajib" className="text-lg font-extrabold">Berkas wajib</h2>{daftar(wajib)}</section>
          <section aria-labelledby="tambahan"><h2 id="tambahan" className="text-lg font-extrabold">Bila ada</h2>{daftar(DAFTAR.filter(b => !b.wajib))}</section>
        </div>
        <p className="text-sm text-bq-redup">Foto langsung dari HP sudah cukup, asal terang dan tulisannya terbaca. Berkas hanya bisa dibuka oleh panitia dan pemegang tautan ini.</p>
      </div>
      <DocumentPreviewModal isOpen={!!lihat} onClose={() => setLihat(null)} title={lihat?.judul ?? ''} fileUrl={lihat?.url ?? ''} badge="Terkirim" />
    </BingkaiPublik>
  );
}
