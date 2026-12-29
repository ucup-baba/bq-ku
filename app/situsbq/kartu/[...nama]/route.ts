import { buatKartu, isiKartu } from '@/lib/situs/kartu';

export const revalidate = 300;
/** Kartunya dibuat saat pertama diminta, lalu disimpan. */
export const generateStaticParams = () => [];

/** Gambar yang muncul saat tautan situs dibagikan. Alamatnya dipasang oleh `kartuTautan`. */
export async function GET(_: Request, { params }: { params: Promise<{ nama: string[] }> }) {
  const kartu = await isiKartu((await params).nama);
  if (!kartu) return new Response('Not Found', { status: 404 });
  return new Response(new Uint8Array(await buatKartu(kartu)), { headers: { 'Content-Type': 'image/jpeg' } });
}
