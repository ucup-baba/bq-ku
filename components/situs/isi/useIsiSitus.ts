'use client';
import { useEffect, useState } from 'react';
import type { IsiDasbor } from '@/lib/db/situs-isi-repo';

export type DataIsi = IsiDasbor & { bolehRekening: boolean };

export function useIsiSitus(): { data: DataIsi | null; galat: string | null } {
  const [data, setData] = useState<DataIsi | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  useEffect(() => {
    let batal = false;
    (async () => {
      const res = await fetch('/api/situs/isi').catch(() => null);
      const d = await res?.json().catch(() => ({}));
      if (batal) return;
      if (res?.ok) setData(d.data); else setGalat(d?.error || 'Isi halaman gagal dimuat. Periksa internetnya, lalu buka ulang.');
    })();
    return () => { batal = true; };
  }, []);
  return { data, galat };
}
