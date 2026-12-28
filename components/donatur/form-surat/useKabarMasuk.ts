'use client';
import { useEffect, useRef, useState } from 'react';
import { isianSurat, type IsianSurat, type KabarMasuk } from '@/lib/donatur/kabar-masuk';

/** Memuat kabar donasi dari website sekali, lalu mengisikan formulir surat dengannya. */
export function useKabarMasuk(id: string | null, isikan: (i: IsianSurat) => void): { kabar: KabarMasuk | null; pesan: string | null } {
  const [kabar, setKabar] = useState<KabarMasuk | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const isikanRef = useRef(isikan);
  isikanRef.current = isikan;

  useEffect(() => {
    if (!id) return;
    let batal = false;
    (async () => {
      const res = await fetch(`/api/donatur/masuk/${encodeURIComponent(id)}`).catch(() => null);
      const d = await res?.json().catch(() => ({}));
      if (batal) return;
      if (!res?.ok) { setPesan(d?.error || 'Kabar donasi gagal dimuat. Muat ulang halaman ini, atau isi suratnya sendiri.'); return; }
      const k: KabarMasuk = d.data;
      if (k.status === 'COCOK') { setPesan('Kabar donasi ini sudah dibuatkan surat, jadi isiannya tidak diambil lagi.'); return; }
      isikanRef.current(isianSurat(k));
      setKabar(k);
    })();
    return () => { batal = true; };
  }, [id]);
  return { kabar, pesan };
}
