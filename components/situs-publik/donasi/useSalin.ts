'use client';
import { useEffect, useRef, useState } from 'react';

const LAMA_TAMPIL = 2600;

async function kePapanKlip(isi: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(isi); return true; } catch { /* browser di dalam aplikasi lain sering menolaknya */ }
  const t = document.createElement('textarea');
  t.value = isi;
  t.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(t);
  t.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { t.remove(); }
}

/** Tombol salin yang tulisannya berganti sebentar. `umumkan` membacakan hasilnya ke pembaca layar. */
export function useSalin(umumkan: (teks: string) => void) {
  const [hasil, setHasil] = useState<{ apa: string; bisa: boolean } | null>(null);
  const jam = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(jam.current), []);
  return {
    salin: async (apa: string, isi: string) => {
      const bisa = await kePapanKlip(isi);
      setHasil({ apa, bisa });
      umumkan(bisa ? `${isi} tersalin` : 'Belum bisa menyalin otomatis, salin manual ya');
      clearTimeout(jam.current);
      jam.current = setTimeout(() => setHasil(null), LAMA_TAMPIL);
    },
    teks: (apa: string, biasa: string) => (hasil?.apa !== apa ? biasa : hasil.bisa ? 'Tersalin' : 'Salin manual, ya'),
    ok: (apa: string) => (hasil?.apa === apa && hasil.bisa ? 'ya' : 'tidak'),
  };
}
export type AlatSalin = ReturnType<typeof useSalin>;
