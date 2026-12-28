'use client';
import { useEffect, useState } from 'react';
import { TITIK, type Panggilan, type Untuk } from '@/lib/situs/donasi';
import type { PropsDonasi } from './jenis';

const KUNCI = 'bq-donasi';
export type Isian = {
  nominal: number | null; lain: boolean; panggilan: Panggilan; nama: string; wa: string; lewat: string; untuk: Untuk;
  /** Dibuat sekali per donasi, supaya kiriman ulang memperbaiki kabar yang sama. */
  idKabar: string | null;
};
const KOSONG: Isian = { nominal: null, lain: false, panggilan: '', nama: '', wa: '', lewat: '', untuk: 'INFAK', idKabar: null };

/** Isian bertahan selama tab ini terbuka, jadi tidak hilang saat pindah ke aplikasi bank. */
export function useIsian(p: PropsDonasi) {
  const [isian, setIsian] = useState(KOSONG);
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    try { const s = sessionStorage.getItem(KUNCI); if (s) setIsian({ ...KOSONG, ...JSON.parse(s) }); } catch { /* isian lama rusak: mulai dari kosong */ }
    setSiap(true);
  }, []);
  useEffect(() => {
    if (siap) try { sessionStorage.setItem(KUNCI, JSON.stringify(isian)); } catch { /* mode privat: cukup di memori */ }
  }, [siap, isian]);

  const cocok = isian.lain ? -1 : p.pilihan.findIndex(x => x.nominal === isian.nominal);
  const pilihan = p.pilihan[cocok] as (typeof p.pilihan)[number] | undefined;
  return {
    isian, ubah: (b: Partial<Isian>) => setIsian(l => ({ ...l, ...b })),
    /** Urutan pilihan yang aktif; -1 bila belum memilih atau menulis nominal sendiri. */
    cocok, kata: pilihan?.kata ?? 'apa saja.', titik: TITIK[pilihan?.warna ?? 'oranye'],
  };
}
export type AlatIsian = ReturnType<typeof useIsian>;
