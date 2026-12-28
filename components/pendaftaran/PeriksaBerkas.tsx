'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, FilePdf, ImageBroken, WarningCircle } from '@phosphor-icons/react';
import { DocumentPreviewModal } from '@/components/ui/DocumentPreviewModal';
import { kelasKartu } from '@/components/ui/Kartu';
import { kelasField } from '@/components/ui/kelas';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolUtama } from '@/components/ui/Tombol';
import type { SantriDocument } from '@/lib/db/santri-repo';
import { BERKAS_DAFTAR, BERKAS_WAWANCARA } from '@/lib/pendaftaran/berkas';
import { kirimApi, pesanGalat } from './kirim';

const STATUS: Record<string, { teks: string; kelas: string }> = {
  VERIFIED: { teks: 'Disetujui', kelas: 'text-bq-hijau' },
  PENDING: { teks: 'Belum diperiksa', kelas: 'text-bq-biru' },
  NEED_FIX: { teks: 'Menunggu diganti wali', kelas: 'text-bq-jingga' },
  REJECTED: { teks: 'Ditolak', kelas: 'text-rose-600 dark:text-rose-400' },
};
const CONTOH = ['Foto buram, tulisannya tidak terbaca', 'Sebagian halaman terpotong', 'Berkasnya tertukar'];
const kelasAksi = 'tekan inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-bq-garis px-2.5 text-sm font-bold disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';

function Gambar({ dok, label, onBuka }: { dok: SantriDocument; label: string; onBuka: () => void }) {
  const [rusak, setRusak] = useState(false);
  const pdf = dok.storagePath.toLowerCase().endsWith('.pdf');
  return (
    <button type="button" onClick={onBuka} disabled={!dok.fileUrl} aria-label={`Lihat ${label}`}
      className="tekan flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-bq-garis bg-slate-100 sm:h-20 sm:w-20 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru dark:bg-slate-800">
      {pdf ? <FilePdf size={32} weight="duotone" className="text-rose-600" aria-hidden="true" />
        : rusak || !dok.fileUrl ? <ImageBroken size={28} className="text-bq-redup" aria-hidden="true" />
          // eslint-disable-next-line @next/next/no-img-element
          : <img src={dok.fileUrl} alt="" loading="lazy" onError={() => setRusak(true)} className="h-full w-full object-cover" />}
    </button>
  );
}

/** Berkas calon: lihat, setujui, atau minta wali menggantinya. */
export function PeriksaBerkas({ santriId, nama, docs }: { santriId: string; nama: string; docs: SantriDocument[] }) {
  const router = useRouter();
  const [lihat, setLihat] = useState<{ dok: SantriDocument; label: string } | null>(null);
  const [ganti, setGanti] = useState<{ dok: SantriDocument; label: string } | null>(null);
  const [catatan, setCatatan] = useState('');
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const simpan = async (dok: SantriDocument, isi: { status: string; catatan?: string }) => {
    setSibuk(dok.id); setGalat(null);
    try {
      await kirimApi(`/api/pendaftaran/${santriId}/berkas/${dok.id}`, 'PATCH', isi);
      setGanti(null);
      router.refresh();
    } catch (e) { setGalat(pesanGalat(e)); } finally { setSibuk(null); }
  };

  // Rapor baru diminta di formulir wawancara, jadi barisnya muncul setelah ada.
  const baris = [...BERKAS_DAFTAR.filter(b => b.kategori !== 'PAS_FOTO'), ...BERKAS_WAWANCARA.filter(b => docs.some(d => d.kategori === b.kategori))]
    .map(b => ({ ...b, dok: docs.find(d => d.kategori === b.kategori) }));
  const belumAda = baris.filter(b => b.wajib && !b.dok).map(b => b.label);

  return (
    <section aria-labelledby="judul-periksa" className={kelasKartu('biasa', 'p-4 sm:p-5')}>
      <h2 id="judul-periksa" className="text-base font-extrabold">Berkas</h2>
      {galat && !ganti && <PesanGalat pesan={galat} className="mt-3" />}
      <ul className="mt-1 divide-y divide-bq-garis">
        {baris.map(({ kategori, label, dok }) => {
          if (!dok) return null;
          const st = STATUS[dok.statusVerifikasi] ?? STATUS.PENDING;
          return (
            <li key={kategori} className="flex gap-3 py-4 sm:gap-4">
              <Gambar dok={dok} label={label} onBuka={() => setLihat({ dok, label })} />
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-snug">{label}</p>
                <p className={`text-sm font-semibold ${st.kelas}`}>{st.teks}</p>
                {dok.statusVerifikasi === 'NEED_FIX' && dok.catatanVerifikasi && <p className="mt-0.5 text-sm text-bq-redup">{dok.catatanVerifikasi}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {dok.statusVerifikasi !== 'VERIFIED' && (
                    <button type="button" disabled={sibuk === dok.id} onClick={() => simpan(dok, { status: 'VERIFIED' })} className={`${kelasAksi} hover:border-bq-hijau`}>
                      <CheckCircle size={18} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Setujui<span className="sr-only"> {label}</span>
                    </button>
                  )}
                  {dok.statusVerifikasi !== 'NEED_FIX' && (
                    <button type="button" disabled={sibuk === dok.id} onClick={() => { setGalat(null); setCatatan(''); setGanti({ dok, label }); }} className={`${kelasAksi} hover:border-bq-jingga`}>
                      <WarningCircle size={18} className="text-bq-jingga" aria-hidden="true" /> Minta ganti<span className="sr-only"> {label}</span>
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {belumAda.length > 0 && (
        <div className="border-t border-bq-garis pt-4">
          <p className="text-sm font-bold">Belum dikirim</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-bq-redup">{belumAda.map(l => <li key={l}>{l}</li>)}</ul>
        </div>
      )}

      <DocumentPreviewModal isOpen={!!lihat} onClose={() => setLihat(null)} title={lihat ? `${lihat.label} ${nama}` : ''} fileUrl={lihat?.dok.fileUrl ?? ''}
        fileType={lihat?.dok.storagePath.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image'} badge={lihat ? (STATUS[lihat.dok.statusVerifikasi] ?? STATUS.PENDING).teks : undefined} />

      <LembarBawah buka={!!ganti} onTutup={() => { if (!sibuk) setGanti(null); }} judul="Minta wali mengganti berkas">
        {ganti && (
          <form className="space-y-4" onSubmit={e => { e.preventDefault(); simpan(ganti.dok, { status: 'NEED_FIX', catatan }); }}>
            <div>
              <label htmlFor="catatan-berkas" className="text-sm font-bold">Apa yang perlu diperbaiki dari {ganti.label.toLowerCase()}?</label>
              <textarea id="catatan-berkas" required rows={3} maxLength={300} value={catatan} onChange={e => setCatatan(e.target.value)} className={`${kelasField()} mt-1.5`} />
              <p className="mt-1 text-sm text-bq-redup">Catatan ini tampil di halaman tanda bukti wali.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {CONTOH.map(c => <button key={c} type="button" onClick={() => setCatatan(c)} className="tekan min-h-9 rounded-full border border-bq-garis px-3 py-1.5 text-left text-sm hover:border-bq-biru">{c}</button>)}
            </div>
            {galat && <PesanGalat pesan={galat} />}
            <TombolUtama type="submit" disabled={!!sibuk || !catatan.trim()} className="w-full">{sibuk ? 'Menyimpan…' : 'Minta ganti'}</TombolUtama>
          </form>
        )}
      </LembarBawah>
    </section>
  );
}
