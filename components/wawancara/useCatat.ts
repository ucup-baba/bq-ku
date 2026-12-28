'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { kirimApi } from '@/components/pendaftaran/kirim';

export type StatusSimpan = 'menyimpan' | 'tersimpan' | 'gagal';
type Kiriman = { kolom: 'catatan' | 'nilai'; kunci: string; isi: object | null };
type Antrean = { isi: Kiriman; timer?: ReturnType<typeof setTimeout>; jalan: Promise<void> | null; kotor: boolean };

/**
 * Simpan otomatis per pertanyaan. Tiap kunci punya antrean sendiri, jadi ketikan baru saat
 * kiriman lama masih berjalan tidak hilang dan urutannya tidak tertukar.
 */
export function useCatat(santriId: string) {
  const [status, setStatus] = useState<Record<string, StatusSimpan>>({});
  const antrean = useRef(new Map<string, Antrean>());

  const jalankan = useCallback((id: string): Promise<void> => {
    const a = antrean.current.get(id);
    if (!a) return Promise.resolve();
    clearTimeout(a.timer); a.timer = undefined;
    if (a.jalan) return a.jalan;
    if (!a.kotor) return Promise.resolve();
    a.jalan = (async () => {
      setStatus(s => ({ ...s, [id]: 'menyimpan' }));
      let berhasil = true;
      while (a.kotor && berhasil) {
        a.kotor = false;
        try { await kirimApi(`/api/pendaftaran/${santriId}/wawancara`, 'PATCH', a.isi); }
        catch { a.kotor = true; berhasil = false; }
      }
      a.jalan = null;
      setStatus(s => ({ ...s, [id]: berhasil ? 'tersimpan' : 'gagal' }));
    })();
    return a.jalan;
  }, [santriId]);

  const catat = useCallback((k: Kiriman, tunda = 0) => {
    const id = `${k.kolom}:${k.kunci}`;
    const a = antrean.current.get(id) ?? { isi: k, jalan: null, kotor: false };
    antrean.current.set(id, a);
    a.isi = k; a.kotor = true;
    clearTimeout(a.timer);
    a.timer = setTimeout(() => { jalankan(id); }, tunda);
  }, [jalankan]);

  /** Kirim semua yang tertunda; false bila masih ada yang gagal. */
  const tuntaskan = useCallback(async (): Promise<boolean> => {
    await Promise.all([...antrean.current.keys()].map(jalankan));
    return ![...antrean.current.values()].some(a => a.kotor);
  }, [jalankan]);

  useEffect(() => {
    const semua = antrean.current;
    const adaSisa = () => [...semua.values()].some(a => a.kotor || a.jalan);
    const tahan = (e: BeforeUnloadEvent) => { if (adaSisa()) e.preventDefault(); };
    const lanjut = () => { tuntaskan(); };
    window.addEventListener('beforeunload', tahan);
    window.addEventListener('online', lanjut);
    // Pindah halaman di dalam aplikasi: yang masih menunggu jeda ketik langsung dikirim.
    return () => { window.removeEventListener('beforeunload', tahan); window.removeEventListener('online', lanjut); tuntaskan(); };
  }, [tuntaskan]);

  return { status, catat, tuntaskan };
}
