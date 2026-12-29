import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Artikel } from '@/components/situs-publik/Artikel';
import { KartuKabar } from '@/components/situs-publik/KartuKabar';
import { ambilSitus } from '@/lib/situs/data';
import { alamatSitus } from '@/lib/situs/domain';
import { ambilDaftarKabar, ambilKabar } from '@/lib/situs/kabar-publik';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
/** Halamannya dibuat saat pertama dibuka, lalu disimpan. */
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, kabar = await ambilKabar(slug);
  if (!kabar) return {};
  const jalur = `/kabar/${kabar.slug}`;
  return {
    title: kabar.judul, description: kabar.ringkasan || undefined, alternates: { canonical: jalur },
    ...kartuTautan({ jalur, kartu: `kabar/${kabar.slug}`, alt: kabar.judul, judul: kabar.judul, terbit: kabar.terbitPada, versi: Date.parse(kabar.updatedAt).toString(36) }),
  };
}

export default async function HalamanSatuKabar({ params }: Props) {
  const { slug } = await params;
  const [{ isi }, kabar, semua] = await Promise.all([ambilSitus(), ambilKabar(slug), ambilDaftarKabar()]);
  if (!kabar) notFound();
  const cadangan = isi.film.luas?.foto ?? null, asal = alamatSitus();
  const kajian = kabar.kategori === 'KAJIAN';
  const lain = semua.filter(k => k.id !== kabar.id && (k.kategori === 'KAJIAN') === kajian).slice(0, 3);
  return (
    <>
      <Artikel kabar={kabar} alamat={asal && `${asal}/kabar/${kabar.slug}`} cadangan={cadangan} />
      {lain.length > 0 && (
        <section className="s-lain" aria-labelledby="judul-lain">
          <div className="s-kepala-bagian"><h2 className="s-tebal" id="judul-lain">{kajian ? 'Kajian lain' : 'Kabar lain'}</h2><Link className="s-garis" href={kajian ? '/kajian' : '/kabar'}>Lihat semua</Link></div>
          <div className="s-petak-kabar">{lain.map(k => <KartuKabar key={k.id} kabar={k} cadangan={cadangan} />)}</div>
        </section>
      )}
    </>
  );
}
