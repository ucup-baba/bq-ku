'use client';
import { useState } from 'react';
import { Check, Copy, Printer, WhatsappLogo } from '@phosphor-icons/react';

const kelas = 'tekan inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-bq-garis bg-bq-surface px-4 text-sm font-bold hover:border-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';

/** Menyimpan tautan tanda bukti: satu-satunya jalan kembali bagi wali yang tidak punya akun. */
export function AksiBukti({ nama, nomor }: { nama: string; nomor: string }) {
  const [tersalin, setTersalin] = useState(false);
  const alamat = () => window.location.origin + window.location.pathname;
  const salin = async () => {
    try { await navigator.clipboard.writeText(alamat()); setTersalin(true); setTimeout(() => setTersalin(false), 2500); }
    catch { window.prompt('Salin tautan ini:', alamat()); }
  };
  const wa = () => {
    const teks = `Tanda bukti pendaftaran ${nama} (${nomor}) di Baitul Qowwam:\n${alamat()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, '_blank', 'noopener,noreferrer');
  };
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <button type="button" onClick={wa} className={`${kelas} col-span-2`}><WhatsappLogo size={20} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Simpan ke WhatsApp</button>
      <button type="button" onClick={salin} className={kelas}>
        {tersalin ? <Check size={18} weight="bold" className="text-bq-hijau" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        <span aria-live="polite">{tersalin ? 'Tersalin' : 'Salin tautan'}</span>
      </button>
      <button type="button" onClick={() => window.print()} className={kelas}><Printer size={18} aria-hidden="true" /> Cetak</button>
    </div>
  );
}
