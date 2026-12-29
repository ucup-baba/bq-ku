import type { Metadata } from 'next';
import { Kalam } from 'next/font/google';
import { DonasiKlien } from '@/components/situs-publik/donasi/DonasiKlien';
import { ambilSitus } from '@/lib/situs/data';
import { alamatSitus } from '@/lib/situs/domain';
import './donasi.css';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Donasi',
  description: 'Bantu santri Baitul Qowwam lewat transfer, QRIS, barang, atau buku. Nomor rekeningnya langsung terlihat.',
  alternates: { canonical: '/donasi' },
  ...kartuTautan({ jalur: '/donasi', kartu: 'donasi', alt: 'Donasi untuk santri Baitul Qowwam' }),
};

/** Tulisan tangan di contoh surat. */
const kalam = Kalam({ weight: '400', subsets: ['latin'], variable: '--font-kalam' });

export default async function HalamanDonasi() {
  const { isi: { donasi, kontak, profil }, rekening, perpus } = await ambilSitus(), alamat = alamatSitus();
  return (
    <main id="isi" tabIndex={-1} className={kalam.variable}>
      <DonasiKlien {...donasi} {...rekening} wa={kontak.wa} peta={kontak.peta} alamat={profil.alamat} perpus={perpus} alamatDonasi={alamat && `${alamat}/donasi`} />
    </main>
  );
}
