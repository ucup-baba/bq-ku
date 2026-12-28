'use client';
import { useEffect, useState } from 'react';
import type { BarisKabarRingkas } from '@/lib/db/situs-repo';

export function useKabar(): { kabar: BarisKabarRingkas[] | null; galat: string | null } {
  const [kabar, setKabar] = useState<BarisKabarRingkas[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  useEffect(() => {
    let batal = false;
    (async () => {
      const res = await fetch('/api/situs/kabar').catch(() => null);
      const d = await res?.json().catch(() => ({}));
      if (batal) return;
      if (res?.ok) setKabar(d.data); else setGalat(d?.error || 'Kabar gagal dimuat. Periksa internetnya, lalu buka ulang halaman ini.');
    })();
    return () => { batal = true; };
  }, []);
  return { kabar, galat };
}
