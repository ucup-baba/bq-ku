'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { bulatan, INDUK, jariMenutup, LANGKAH, RIAK, type Titik } from '@/lib/situs/donasi-tampil';
import type { Langkah } from '@/lib/situs/donasi';

const MULUS = 'cubic-bezier(.65,0,.2,1)';
/** Dibaca setiap kali mau bergerak, jadi langsung ikut kalau pengaturan HP-nya diubah. */
export const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const urutanKini = () => (typeof history.state?.urutan === 'number' ? history.state.urutan as number : 0);
const dariAlamat = (): Langkah => LANGKAH.find(l => l === location.hash.slice(1)) ?? 'pilih';

/**
 * Perpindahan antar layar donasi. Layarnya ikut tertulis di alamat (#kirim), jadi tombol kembali di HP bekerja
 * dan halaman yang dimuat ulang tidak mengulang dari awal. Tombol yang ditekan membesar jadi lingkaran sampai
 * menutup layar berikutnya.
 */
export function useLayar(bolehTerima: () => boolean) {
  const [{ langkah, lama }, setLayar] = useState<{ langkah: Langkah; lama: Langkah | null }>({ langkah: 'pilih', lama: null });
  const akar = useRef<HTMLDivElement>(null), riak = useRef<HTMLDivElement>(null);
  const asal = useRef<Titik | null>(null);
  const boleh = useRef(bolehTerima);
  boleh.current = bolehTerima;

  const ganti = useCallback((ke: Langkah, dari?: DOMRect | null) => {
    asal.current = dari
      ? { x: dari.left + dari.width / 2, y: dari.top + dari.height / 2, r: Math.min(dari.width, dari.height) / 2 }
      : { x: innerWidth / 2, y: innerHeight / 2, r: 0 };
    akar.current?.style.setProperty('--geser', `${-scrollY}px`);
    setLayar(l => (l.langkah === ke ? l : { langkah: ke, lama: tenang() ? null : l.langkah }));
  }, []);

  const pindah = useCallback((ke: Langkah, dari?: Element | null) => {
    history.pushState({ urutan: urutanKini() + 1 }, '', `#${ke}`);
    ganti(ke, dari?.getBoundingClientRect());
  }, [ganti]);

  const kembali = useCallback(() => {
    if (urutanKini() > 0) { history.back(); return; }
    const ke = INDUK[dariAlamat()] ?? 'pilih';
    history.replaceState({ urutan: 0 }, '', `#${ke}`);
    ganti(ke);
  }, [ganti]);

  useEffect(() => {
    const ikuti = () => { const l = dariAlamat(); return l === 'terima' && !boleh.current() ? 'pilih' : l; };
    setLayar({ langkah: ikuti(), lama: null });
    const naik = () => ganti(ikuti());
    addEventListener('popstate', naik);
    return () => removeEventListener('popstate', naik);
  }, [ganti]);

  useLayoutEffect(() => {
    const t = asal.current, layar = document.getElementById(`s-${langkah}`);
    if (!t || !layar) return;
    asal.current = null;
    scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById(`j-${langkah}`)?.focus({ preventScroll: true });
    if (tenang()) return;
    // Warna hanya lewat sebagai garis tipis: dua lingkaran melaju bersama, selisihnya setebal garis itu.
    const jauh = jariMenutup(t, innerWidth, innerHeight), tebal = Math.max(28, Math.min(innerWidth, innerHeight) * 0.05), waktu = { duration: 640, easing: MULUS };
    riak.current!.style.background = `var(--${RIAK[langkah]})`;
    const garis = riak.current!.animate([{ visibility: 'visible', clipPath: bulatan(t, t.r) }, { visibility: 'visible', clipPath: bulatan(t, jauh + tebal) }], waktu);
    const buka = layar.animate([{ clipPath: bulatan(t, 0) }, { clipPath: bulatan(t, jauh) }], waktu);
    buka.onfinish = () => setLayar(l => ({ ...l, lama: null }));
    return () => { garis.cancel(); buka.cancel(); };
  }, [langkah]);

  return { langkah, lama, akar, riak, pindah, kembali };
}
