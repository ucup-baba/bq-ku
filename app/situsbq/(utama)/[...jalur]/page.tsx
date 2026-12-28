import { notFound, permanentRedirect } from 'next/navigation';
import { ambilKabar } from '@/lib/situs/kabar-publik';

/**
 * Alamat tulisan dari situs lama (misalnya /2026/07/judul-tulisan) diarahkan ke kabarnya, jadi tautan yang
 * sudah tersebar tidak mati. Yang tidak dikenal mendapat halaman 404 milik situs.
 */
export default async function AlamatLama({ params }: { params: Promise<{ jalur: string[] }> }) {
  const slug = (await params).jalur.at(-1) ?? '';
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && await ambilKabar(slug)) permanentRedirect(`/kabar/${slug}`);
  notFound();
}
