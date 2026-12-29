import type { Metadata } from 'next';
import { Beranda } from '@/components/situs-publik/Beranda';
import { ambilSitus } from '@/lib/situs/data';
import { ambilDaftarKabar, ambilKajian } from '@/lib/situs/kabar-publik';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
export const metadata: Metadata = { alternates: { canonical: '/' }, ...kartuTautan({ jalur: '/', kartu: 'beranda', alt: 'Baitul Qowwam. Bisa jadi apa saja.' }) };

export default async function HalamanBeranda() {
  const [situs, kabar, kajian] = await Promise.all([ambilSitus(), ambilDaftarKabar(), ambilKajian()]);
  return <Beranda situs={situs} kabar={kabar} kajian={kajian} />;
}
