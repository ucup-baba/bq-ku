'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowCounterClockwise, Check, Printer, CheckCircle, Copy, WhatsappLogo } from '@phosphor-icons/react';
import { kelasKartu } from '@/components/ui/Kartu';
import { kelasField } from '@/components/ui/kelas';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasTombolUtama, TombolUtama } from '@/components/ui/Tombol';
import type { Santri } from '@/lib/db/santri-repo';
import { pesanBelumDiterima, pesanDiterima, pesanTautan, tautanWa } from '@/lib/pendaftaran/pesan';
import { HARI_TAUTAN, tanggalWib, type StatusPendaftaran } from '@/lib/pendaftaran/status';
import { nomorWali } from '@/lib/santri/pengingat';
import { statusBerkas } from '@/lib/santri/ringkasan';
import { kirimApi, pesanGalat } from './kirim';

type Dialog = 'terima' | 'tolak' | 'tautan' | null;
const kelasLembut = 'tekan inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-bq-garis px-4 text-sm font-bold hover:border-bq-biru disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';

/** Keputusan panitia dan jalur menghubungi wali. */
export function PanelKeputusan({ santri, daftarUlang }: { santri: Santri; daftarUlang: string | null }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [alasan, setAlasan] = useState('');
  const [tautan, setTautan] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const status = (santri.statusPendaftaran ?? 'CALON') as StatusPendaftaran;
  const nama = santri.namaLengkap;
  const nomor = santri.nomorPendaftaran ?? '';
  const wa = nomorWali(santri.kontakWali);
  const s = statusBerkas(santri.documents);
  const belumDiperiksa = (santri.documents ?? []).filter(d => d.statusVerifikasi === 'PENDING').length;
  const siap = s.lengkap && belumDiperiksa === 0;
  const keadaan = [
    s.kurang.length ? `${s.kurang.length} berkas belum ada` : '',
    belumDiperiksa ? `${belumDiperiksa} berkas belum diperiksa` : '',
    s.perluPerbaikan.length ? `${s.perluPerbaikan.length} berkas menunggu diganti wali` : '',
  ].filter(Boolean).join(', ');

  const jalankan = async (f: () => Promise<void>) => {
    setSibuk(true); setGalat(null);
    try { await f(); } catch (e) { setGalat(pesanGalat(e)); } finally { setSibuk(false); }
  };
  const buka = (d: Dialog) => { setGalat(null); setAlasan(''); setDialog(d); };
  const putuskan = (st: StatusPendaftaran, catatan?: string) => jalankan(async () => {
    await kirimApi(`/api/pendaftaran/${santri.id}`, 'PATCH', { status: st, catatan });
    setDialog(null);
    router.refresh();
  });
  const siapkanTautan = () => {
    setTautan(null); setTersalin(false); buka('tautan');
    jalankan(async () => {
      const { token } = await kirimApi<{ token: string }>(`/api/pendaftaran/${santri.id}/tautan`, 'POST');
      setTautan(`${window.location.origin}/pendaftaranbq/${token}`);
    });
  };
  const tutup = () => { if (!sibuk) setDialog(null); };

  return (
    <section aria-labelledby="judul-keputusan" className={kelasKartu('biasa', 'space-y-3 p-4 sm:p-5')}>
      {status === 'CALON' && (
        <>
          <div>
            <h2 id="judul-keputusan" className="text-base font-extrabold">Keputusan</h2>
            <p className="mt-0.5 text-sm text-bq-redup">Daftar {tanggalWib(santri.tanggalDaftar)}. {siap ? 'Semua berkas wajib sudah disetujui.' : `${keadaan}.`}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            <TombolUtama onClick={() => buka('terima')}>Terima</TombolUtama>
            <button type="button" onClick={() => buka('tolak')} className={kelasLembut}>Tidak diterima</button>
          </div>
        </>
      )}
      {status === 'DITERIMA' && (
        <>
          <div>
            <h2 id="judul-keputusan" className="flex items-center gap-2 text-base font-extrabold"><CheckCircle size={22} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Diterima sebagai santri</h2>
            <p className="mt-0.5 text-sm text-bq-redup">{daftarUlang ? `Daftar ulang ${daftarUlang}. ` : 'Tanggal daftar ulang belum diisi di Pendaftaran, Pengaturan. '}{siap ? '' : `Masih ada ${keadaan}.`}</p>
          </div>
          {wa && <a href={tautanWa(wa, pesanDiterima({ nama, nomor, daftarUlang }))} target="_blank" rel="noopener noreferrer" className={`${kelasTombolUtama} w-full`}><WhatsappLogo size={20} weight="fill" aria-hidden="true" /> Kabari wali</a>}
          <Link href={`/pendaftaran/cetak?calon=${santri.id}`} className={kelasLembut}><Printer size={20} aria-hidden="true" /> Cetak lembar daftar ulang</Link>
          <Link href={`/santri/${santri.id}`} className={kelasLembut}>Buka profil santri</Link>
        </>
      )}
      {status === 'DITOLAK' && (
        <>
        <div>
          <h2 id="judul-keputusan" className="text-base font-extrabold">Tidak diterima</h2>
          <p className="mt-0.5 text-sm text-bq-redup">Diputuskan {tanggalWib(santri.diputuskanAt)}.</p>
          {santri.catatanPendaftaran && <p className="mt-2 text-sm">Alasan: {santri.catatanPendaftaran}</p>}
        </div>
        {wa && <a href={tautanWa(wa, pesanBelumDiterima({ nama, nomor }))} target="_blank" rel="noopener noreferrer" className={kelasLembut}><WhatsappLogo size={20} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Kabari wali</a>}
        </>
      )}
      {status !== 'DITOLAK' && <button type="button" onClick={siapkanTautan} className={kelasLembut}><WhatsappLogo size={20} weight="fill" className="text-bq-hijau" aria-hidden="true" /> {siap ? 'Kirim tautan tanda bukti' : 'Minta berkas ke wali'}</button>}
      {status !== 'CALON' && (
        <button type="button" disabled={sibuk} onClick={() => putuskan('CALON')} className={kelasLembut}><ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" /> Kembalikan jadi calon</button>
      )}
      {galat && !dialog && <PesanGalat pesan={galat} />}

      <LembarBawah buka={dialog === 'terima'} onTutup={tutup} judul={`Terima ${nama}?`}>
        <div className="space-y-4">
          <p className="text-sm">{nama} akan masuk ke daftar santri. Wali melihat status Diterima di halaman tanda buktinya.</p>
          {!siap && <p className="rounded-2xl bg-orange-50 p-3 text-sm text-orange-900 dark:bg-orange-950/40 dark:text-orange-100">Masih ada {keadaan}. Wali tetap bisa menyusulkannya lewat tautan tanda bukti setelah {nama} diterima.</p>}
          {galat && <PesanGalat pesan={galat} />}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className={kelasLembut}>Batal</button>
            <TombolUtama disabled={sibuk} onClick={() => putuskan('DITERIMA')}>{sibuk ? 'Menyimpan…' : 'Terima'}</TombolUtama>
          </div>
        </div>
      </LembarBawah>

      <LembarBawah buka={dialog === 'tolak'} onTutup={tutup} judul="Tidak diterima">
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); putuskan('DITOLAK', alasan); }}>
          <div>
            <label htmlFor="alasan-tolak" className="text-sm font-bold">Alasan</label>
            <textarea id="alasan-tolak" required rows={3} maxLength={300} value={alasan} onChange={e => setAlasan(e.target.value)} className={`${kelasField()} mt-1.5`} />
            <p className="mt-1 text-sm text-bq-redup">Hanya panitia yang melihat alasan ini. Wali melihat status Belum diterima.</p>
          </div>
          {galat && <PesanGalat pesan={galat} />}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className={kelasLembut}>Batal</button>
            <TombolUtama type="submit" disabled={sibuk || !alasan.trim()}>{sibuk ? 'Menyimpan…' : 'Simpan'}</TombolUtama>
          </div>
        </form>
      </LembarBawah>

      <LembarBawah buka={dialog === 'tautan'} onTutup={tutup} judul="Tautan untuk wali">
        <div className="space-y-4">
          <p className="text-sm">Lewat tautan ini wali bisa melihat status dan mengirim berkas tanpa login. Berlaku {HARI_TAUTAN} hari.</p>
          {tautan
            ? <p className="break-all rounded-2xl border border-bq-garis p-3 text-sm">{tautan}</p>
            : !galat && <p role="status" className="rounded-2xl border border-bq-garis p-3 text-sm text-bq-redup">Menyiapkan tautan…</p>}
          {galat && <PesanGalat pesan={galat} />}
          {tautan && (
            <div className="space-y-2">
              {wa
                ? <a href={tautanWa(wa, pesanTautan({ nama, nomor, docs: santri.documents, url: tautan }))} target="_blank" rel="noopener noreferrer" className={`${kelasTombolUtama} w-full`}><WhatsappLogo size={20} weight="fill" aria-hidden="true" /> Tulis pesan WhatsApp</a>
                : <p className="text-sm text-bq-redup">Nomor WhatsApp wali belum ada. Salin tautannya lalu kirim sendiri.</p>}
              <button type="button" className={kelasLembut} onClick={async () => {
                try { await navigator.clipboard.writeText(tautan); setTersalin(true); } catch { window.prompt('Salin tautan ini:', tautan); }
              }}>{tersalin ? <Check size={18} weight="bold" className="text-bq-hijau" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />} {tersalin ? 'Tersalin' : 'Salin tautan'}</button>
            </div>
          )}
        </div>
      </LembarBawah>
    </section>
  );
}
