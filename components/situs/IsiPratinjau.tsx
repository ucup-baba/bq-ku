'use client';
import { useEffect, useState } from 'react';
import { Artikel } from '@/components/situs-publik/Artikel';
import type { Foto } from '@/lib/situs/isi';
import { ambilPratinjau, type KabarPratinjau } from '@/lib/situs/pratinjau';

export function IsiPratinjau({ cadangan }: { cadangan: Foto | null }) {
  const [kabar, setKabar] = useState<KabarPratinjau | null | undefined>(undefined);
  useEffect(() => { setKabar(ambilPratinjau()); }, []);
  if (kabar === undefined) return null;
  if (!kabar) return <p style={{ padding: '3rem' }}>Belum ada kabar untuk dilihat. Buka pratinjau dari halaman tulis kabar.</p>;
  // Tautan di dalamnya menuju alamat situs, bukan dasbor, jadi dimatikan.
  return <div inert><Artikel kabar={{ ...kabar, slug: '' }} alamat={null} cadangan={cadangan} /></div>;
}
