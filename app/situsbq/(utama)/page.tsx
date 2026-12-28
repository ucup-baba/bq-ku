import type { Metadata } from 'next';
import { Beranda } from '@/components/situs-publik/Beranda';
import { ambilSitus } from '@/lib/situs/data';

export const revalidate = 300;
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HalamanBeranda() {
  return <Beranda situs={await ambilSitus()} />;
}
