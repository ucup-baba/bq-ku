import type { Metadata } from 'next';
import Link from 'next/link';
import { BisaJadi } from '@/components/situs-publik/Huruf';
import { KepalaSitus } from '@/components/situs-publik/KepalaSitus';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan' };

export default function TidakDitemukan() {
  return (
    <KepalaSitus judul={<><BisaJadi /> salah alamat.</>} label="Bisa jadi salah alamat.">
      <p>Halaman ini tidak ada, atau alamatnya sudah berubah.</p>
      <p className="s-deret"><Link className="s-pil" href="/">Ke beranda</Link><Link className="s-garis" href="/kabar">Cari di kabar</Link></p>
    </KepalaSitus>
  );
}
