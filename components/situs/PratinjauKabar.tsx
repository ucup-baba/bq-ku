'use client';
import { useEffect, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { TombolIkon } from '@/components/ui/Tombol';

/** Halaman kabar persis seperti di situs, dalam bingkai seukuran HP atau laptop. Isinya dititipkan lewat `titipPratinjau`. */
export function PratinjauKabar({ onTutup }: { onTutup: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [layar, setLayar] = useState<'laptop' | 'hp'>('laptop');
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} onClose={onTutup} aria-label="Pratinjau kabar" className="!m-0 h-dvh max-h-none w-screen max-w-none bg-slate-900/70 p-0 backdrop:bg-transparent">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-bq-garis bg-bq-surface px-4 py-2">
          <p className="min-w-0 truncate text-sm font-extrabold text-bq-tinta">Pratinjau, belum tampil di situs</p>
          <div className="flex shrink-0 items-center gap-2">
            <ChipPilihan className="hidden md:inline-flex" label="Ukuran layar" nilai={layar} onPilih={setLayar} opsi={[{ value: 'laptop', label: 'Laptop' }, { value: 'hp', label: 'HP' }]} />
            <TombolIkon ikon={X} label="Tutup pratinjau" varian="polos" onClick={() => dialog.current?.close()} />
          </div>
        </div>
        <iframe src="/situs/pratinjau" title="Pratinjau kabar" className={`mx-auto min-h-0 w-full flex-1 bg-white ${layar === 'hp' ? 'md:my-4 md:max-w-[390px] md:rounded-3xl' : ''}`} />
      </div>
    </dialog>
  );
}
