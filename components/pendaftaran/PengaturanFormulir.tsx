'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowSquareOut, Check, Copy, GearSix, Printer } from '@phosphor-icons/react';
import { kelasKartu } from '@/components/ui/Kartu';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolUtama } from '@/components/ui/Tombol';
import { tahunAjaran, type PengaturanPendaftaran } from '@/lib/pendaftaran/status';
import { Isian } from './isian';
import { GalatKirim, kirimApi, pesanGalat } from './kirim';

const kelasTombol = 'tekan inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-bq-garis px-4 text-sm font-bold hover:border-bq-biru disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';

/** Keadaan formulir publik: dibuka/ditutup, tautannya, tahun ajaran, dan WhatsApp panitia. */
export function PengaturanFormulir({ awal }: { awal: PengaturanPendaftaran }) {
  const router = useRouter();
  const [p, setP] = useState(awal);
  const [dialog, setDialog] = useState(false);
  const [tahun, setTahun] = useState(String(awal.tahunMasuk));
  const [wa, setWa] = useState(awal.kontakWa ?? '');
  const [ulang, setUlang] = useState({ sampai: awal.daftarUlangSampai ?? '', tempat: awal.daftarUlangTempat ?? '' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  const simpan = async (baru: PengaturanPendaftaran) => {
    setSibuk(true); setGalat(null); setFields({});
    try {
      setP(await kirimApi<PengaturanPendaftaran>('/api/pendaftaran/pengaturan', 'PUT', baru));
      setDialog(false);
      router.refresh();
    } catch (e) {
      setGalat(pesanGalat(e));
      if (e instanceof GalatKirim) setFields(e.fields);
    } finally { setSibuk(false); }
  };
  const salin = async () => {
    const url = `${window.location.origin}/pendaftaranbq`;
    try { await navigator.clipboard.writeText(url); setTersalin(true); setTimeout(() => setTersalin(false), 2500); }
    catch { window.prompt('Salin tautan ini:', url); }
  };
  const bukaDialog = () => { setTahun(String(p.tahunMasuk)); setWa(p.kontakWa ?? ''); setUlang({ sampai: p.daftarUlangSampai ?? '', tempat: p.daftarUlangTempat ?? '' }); setGalat(null); setFields({}); setDialog(true); };

  return (
    <section aria-label="Formulir publik" className={kelasKartu('biasa', 'p-4 sm:p-5')}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${p.buka ? 'bg-bq-hijau' : 'bg-slate-400'}`} />
            {p.buka ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}
          </h2>
          <p className="mt-0.5 text-sm text-bq-redup">
            {p.buka ? `Wali bisa mendaftar untuk tahun ajaran ${tahunAjaran(p.tahunMasuk)}.` : 'Halaman publik menampilkan pemberitahuan bahwa pendaftaran belum dibuka.'}
            {p.buka && !p.kontakWa && ' Nomor WhatsApp panitia belum diisi.'}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {p.buka ? (
            <>
              <button type="button" onClick={salin} className={kelasTombol}>
                {tersalin ? <Check size={18} weight="bold" className="text-bq-hijau" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                <span aria-live="polite">{tersalin ? 'Tersalin' : 'Salin tautan'}</span>
              </button>
              <button type="button" disabled={sibuk} onClick={bukaDialog} className={kelasTombol}><GearSix size={18} aria-hidden="true" /> Pengaturan</button>
            </>
          ) : <TombolUtama onClick={bukaDialog}>Buka pendaftaran</TombolUtama>}
          <a href="/pendaftaranbq" target="_blank" rel="noopener"
            className={kelasTombol}><ArrowSquareOut size={18} aria-hidden="true" /> Lihat formulir</a>
          <Link href="/pendaftaran/cetak" className={kelasTombol}><Printer size={18} aria-hidden="true" /> Cetak formulir</Link>
        </div>
      </div>
      {galat && !dialog && <PesanGalat pesan={galat} className="mt-3" />}

      <LembarBawah buka={dialog} onTutup={() => { if (!sibuk) setDialog(false); }} judul={p.buka ? 'Pengaturan pendaftaran' : 'Buka pendaftaran'}>
        <form noValidate className="space-y-5" onSubmit={e => { e.preventDefault(); simpan({ buka: true, tahunMasuk: Number(tahun), kontakWa: wa, daftarUlangSampai: ulang.sampai, daftarUlangTempat: ulang.tempat }); }}>
          <Isian nama="tahunMasuk" label="Tahun masuk" nilai={tahun} onUbah={v => setTahun(v.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" galat={fields.tahunMasuk}
            petunjuk={/^\d{4}$/.test(tahun) ? `Tampil sebagai tahun ajaran ${tahunAjaran(Number(tahun))}` : undefined} />
          <Isian nama="kontakWa" label="WhatsApp panitia" opsional nilai={wa} onUbah={setWa} type="tel" inputMode="tel" galat={fields.kontakWa} petunjuk="Tampil di halaman publik untuk wali yang ingin bertanya" />
          <Isian nama="daftarUlangSampai" label="Daftar ulang paling lambat" opsional nilai={ulang.sampai} onUbah={v => setUlang(u => ({ ...u, sampai: v }))} type="date" galat={fields.daftarUlangSampai} />
          <Isian nama="daftarUlangTempat" label="Tempat daftar ulang" opsional nilai={ulang.tempat} onUbah={v => setUlang(u => ({ ...u, tempat: v }))} maxLength={90} placeholder="Contoh: kantor pondok" galat={fields.daftarUlangTempat} petunjuk="Otomatis masuk ke pesan WhatsApp untuk calon yang diterima" />
          {galat && <PesanGalat pesan={galat} />}
          <TombolUtama type="submit" disabled={sibuk} className="w-full">{sibuk ? 'Menyimpan…' : p.buka ? 'Simpan' : 'Buka pendaftaran'}</TombolUtama>
          {p.buka && (
            <div className="border-t border-bq-garis pt-4">
              <p className="text-sm text-bq-redup">Bila ditutup, formulir tidak bisa diisi lagi. Data calon yang sudah masuk tetap tersimpan.</p>
              <button type="button" disabled={sibuk} onClick={() => simpan({ ...p, buka: false })}
                className={`${kelasTombol} mt-3 w-full text-rose-700 hover:border-rose-400 dark:text-rose-300`}>Tutup pendaftaran</button>
            </div>
          )}
        </form>
      </LembarBawah>
    </section>
  );
}
