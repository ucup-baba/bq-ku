import { notFound } from 'next/navigation';

/** Alamat yang tidak dikenal mendapat halaman 404 milik situs, bukan 404 polos milik seluruh aplikasi. */
export default function AlamatTidakDikenal() {
  notFound();
}
