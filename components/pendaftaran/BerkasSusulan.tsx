'use client';
import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, CircleNotch, Clock, UploadSimple, WarningCircle } from '@phosphor-icons/react';
import { berkasTerkunci, BERKAS_DAFTAR, TERIMA_BERKAS, TERIMA_FOTO, type BerkasCalon } from '@/lib/pendaftaran/berkas';
import type { StatusPendaftaran } from '@/lib/pendaftaran/status';
import { unggahBerkas } from '@/lib/pendaftaran/unggah';

const TANDA = {
  belum: { ikon: UploadSimple, kelas: 'text-bq-redup', teks: 'Belum ada' },
  menunggu: { ikon: Clock, kelas: 'text-bq-biru', teks: 'Terkirim, menunggu diperiksa' },
  disetujui: { ikon: CheckCircle, kelas: 'text-bq-hijau', teks: 'Disetujui panitia' },
  perbaiki: { ikon: WarningCircle, kelas: 'text-bq-jingga', teks: 'Perlu diganti' },
} as const;

function Baris({ b, token, terkunci }: { b: BerkasCalon; token: string; terkunci: boolean }) {
  const id = useId();
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const info = BERKAS_DAFTAR.find(x => x.kategori === b.kategori)!;
  const t = TANDA[b.status];
  const teks = b.kategori === 'PAS_FOTO' && b.status === 'menunggu' ? 'Terkirim' : t.teks;

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setSibuk(true); setGalat(null);
    try { await unggahBerkas(token, b.kategori, f); router.refresh(); }
    catch (err) { setGalat(err instanceof Error ? err.message : 'Berkas gagal diunggah. Coba lagi.'); }
    finally { setSibuk(false); }
  };

  return (
    <li className="py-3.5">
      <div className="flex items-center gap-3">
        <t.ikon size={24} weight={b.status === 'belum' ? 'regular' : 'fill'} className={`shrink-0 ${t.kelas}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-snug">{info.label}</p>
          <p className={`text-sm ${b.status === 'belum' ? 'text-bq-redup' : `font-semibold ${t.kelas}`}`}>{b.status === 'belum' && !info.wajib ? 'Bila ada' : teks}</p>
          {b.catatan && <p className="mt-1 text-sm">Catatan panitia: {b.catatan}</p>}
        </div>
        {!terkunci && b.status !== 'disetujui' && (
          <label htmlFor={id} className={`tekan inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-4 text-sm font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru ${sibuk ? 'pointer-events-none opacity-60' : ''} ${
            b.status === 'perbaiki' || (b.status === 'belum' && info.wajib) ? 'border-bq-tombol bg-bq-tombol text-white' : 'border-bq-garis bg-bq-surface hover:border-bq-hijau'}`}>
            {sibuk && <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />}
            {sibuk ? 'Mengunggah…' : b.status === 'belum' ? 'Unggah' : 'Ganti'}<span className="sr-only"> {info.label}</span>
            <input id={id} type="file" disabled={sibuk} accept={b.kategori === 'PAS_FOTO' ? TERIMA_FOTO : TERIMA_BERKAS} onChange={pilih} className="sr-only" />
          </label>
        )}
      </div>
      {galat && <p role="alert" className="mt-2 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>}
    </li>
  );
}

/** Kelengkapan berkas di halaman tanda bukti; unggah susulan langsung per baris. */
export function BerkasSusulan({ berkas, token, status }: { berkas: BerkasCalon[]; token: string; status: StatusPendaftaran }) {
  return (
    <ul className="divide-y divide-bq-garis border-y border-bq-garis">
      {berkas.map(b => <Baris key={b.kategori} b={b} token={token} terkunci={berkasTerkunci(status, b.kategori)} />)}
    </ul>
  );
}
