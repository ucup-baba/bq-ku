import { notFound } from 'next/navigation';
import { FormBagian } from '@/components/situs/isi/FormBagian';
import { alamatSitus } from '@/lib/situs/domain';
import { BAGIAN_ISI } from '@/lib/situs/isi';

export const metadata = { title: 'Isi halaman — BQ-ku' };

export default async function BagianPage({ params }: { params: Promise<{ bagian: string }> }) {
  const { bagian } = await params, kenal = ([...BAGIAN_ISI, 'rekening'] as const).find(b => b === bagian);
  if (!kenal) notFound();
  return <FormBagian bagian={kenal} alamatSitus={alamatSitus()} />;
}
