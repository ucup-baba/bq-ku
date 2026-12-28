'use client';
import { useEffect, useState } from 'react';
import { useNotifikasi } from '@/components/notifikasi/NotifikasiProvider';
import type { KabarMasuk } from '@/lib/donatur/kabar-masuk';

const GAGAL = 'Tidak bisa terhubung ke server. Periksa internetnya, lalu coba lagi.';

export function useDonasiMasuk() {
  const { muatUlang } = useNotifikasi();
  const [kabar, setKabar] = useState<KabarMasuk[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    (async () => {
      const res = await fetch('/api/donatur/masuk').catch(() => null);
      const d = await res?.json().catch(() => ({}));
      if (batal) return;
      if (res?.ok) setKabar(d.data); else setGalat(d?.error || GAGAL);
    })();
    return () => { batal = true; };
  }, []);

  const tandai = async (id: string, status: 'BARU' | 'TIDAK_KETEMU') => {
    setSibuk(id);
    setGalat(null);
    const res = await fetch(`/api/donatur/masuk/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
    }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    setSibuk(null);
    if (!res?.ok) { setGalat(d?.error || GAGAL); return; }
    setKabar(l => l && l.map(k => (k.id === id ? { ...k, status, diperiksaPada: status === 'BARU' ? null : new Date().toISOString() } : k)));
    muatUlang();
  };
  return { kabar, galat, sibuk, tandai };
}
