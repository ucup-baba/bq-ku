import type { Metadata } from 'next';
import { Kalam } from 'next/font/google';
import { DonasiKlien } from '@/components/situs-publik/donasi/DonasiKlien';
import { ambilSitus } from '@/lib/situs/data';
import { alamatPerpus, alamatSitus } from '@/lib/situs/domain';
import './donasi.css';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Donasi',
  description: 'Cara donasi ke Baitul Qowwam: pilih nominal, transfer, lalu kabari kami. Bisa lewat rekening, QRIS, atau barang.',
  alternates: { canonical: '/donasi' },
};

const kalam = Kalam({ weight: '400', subsets: ['latin'], variable: '--font-kalam', display: 'swap' });

export default async function HalamanDonasi() {
  const situs = await ambilSitus();
  const { isi, rekening } = situs;
  const d = isi.donasi;
  const perpus = alamatPerpus();
  return (
    <main id="isi" tabIndex={-1} className={kalam.variable}>
      <DonasiKlien
        pilihan={d.pilihan.map(x => ({ nominal: x.nominal, kata: x.kata, foto: x.foto, warna: x.warna }))}
        rekening={rekening.rekening.map(r => ({ bank: r.bank, nomor: r.nomor, nama: r.nama }))}
        qris={rekening.qris}
        barang={d.barang}
        fotoBebas={d.fotoBebas}
        fotoBarang={d.fotoBarang}
        guna={d.guna}
        wa={isi.kontak.wa}
        alamat={isi.profil.alamat}
        peta={isi.kontak.peta}
        perpus={perpus ? `${perpus}` : null}
        alamatDonasi={`${alamatSitus() ?? ''}/donasi`}
      />
    </main>
  );
}
