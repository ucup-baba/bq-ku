'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash } from '@phosphor-icons/react';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kirimApi, pesanGalat } from './kirim';

/** Hapus permanen satu pendaftaran beserta berkasnya (Superadmin), jauh dari tombol keputusan. */
export function HapusCalon({ id, nama, nomor }: { id: string; nama: string; nomor: string }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const tutup = () => { if (!sibuk) { setBuka(false); setGalat(null); } };
  const hapus = async () => {
    setSibuk(true); setGalat(null);
    try {
      await kirimApi(`/api/santri/${id}`, 'DELETE');
      router.replace('/pendaftaran');
      router.refresh();
    } catch (e) { setGalat(pesanGalat(e)); setSibuk(false); }
  };
  return (
    <>
      <button type="button" onClick={() => setBuka(true)} className="tekan inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-bold text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
        <Trash size={18} aria-hidden="true" /> Hapus pendaftaran ini
      </button>
      <LembarBawah buka={buka} onTutup={tutup} judul="Hapus pendaftaran ini?">
        <div className="space-y-4">
          <p className="text-sm">Data {nama} ({nomor}) beserta semua berkasnya akan <strong>dihapus permanen</strong> dan tidak bisa dikembalikan.</p>
          {galat && <PesanGalat pesan={galat} />}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className="tekan h-11 rounded-2xl border border-bq-garis text-sm font-bold">Batal</button>
            <button type="button" disabled={sibuk} onClick={hapus} className="tekan h-11 rounded-2xl bg-rose-600 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">{sibuk ? 'Menghapus…' : 'Ya, hapus'}</button>
          </div>
        </div>
      </LembarBawah>
    </>
  );
}
