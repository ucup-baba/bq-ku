'use client';
import { useEffect, useRef, useState } from 'react';

const LEBAR_A4 = 794;
export const CSS_CETAK = `
@page { size: A4 portrait; margin: 10mm 14mm; }
@media print {
  /* Tanpa color-scheme terang, pinggiran kertas ikut hitam di mode gelap. */
  html, body { background: #fff !important; color-scheme: light !important; }
  .kertas { zoom: 1 !important; width: auto !important; padding: 0 !important; margin: 0 !important; box-shadow: none !important; }
  .kertas + .kertas { break-before: page; }
}`;
export const KELAS_KERTAS = 'kertas mx-auto w-[210mm] bg-white px-[14mm] py-[10mm] text-black shadow-angkat [color-scheme:light]';

/** Di HP, kertas A4 dikecilkan supaya terlihat utuh. */
export function useSkalaA4() {
  const [skala, setSkala] = useState(1);
  const wadah = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ukur = () => { if (wadah.current) setSkala(Math.min(1, wadah.current.clientWidth / LEBAR_A4)); };
    ukur();
    window.addEventListener('resize', ukur);
    return () => window.removeEventListener('resize', ukur);
  }, []);
  return { skala, wadah };
}
