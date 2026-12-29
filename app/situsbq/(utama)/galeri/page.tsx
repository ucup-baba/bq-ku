import type { Metadata } from 'next';
import Link from 'next/link';
import { KepalaSitus } from '@/components/situs-publik/KepalaSitus';
import { ambilGaleri } from '@/lib/situs/galeri-publik';
import { srcSetGambar, urlGambar } from '@/lib/situs/gambar';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Galeri', description: 'Foto kegiatan dan keseharian santri Baitul Qowwam di Tempel, Sleman.', alternates: { canonical: '/galeri' },
  ...kartuTautan({ jalur: '/galeri', kartu: 'galeri', alt: 'Galeri Baitul Qowwam' }),
};

/** Foto di layar pertama dimuat langsung, sisanya menyusul saat digulir. */
const SEGERA = 3;

export default async function HalamanGaleri() {
  const foto = await ambilGaleri();
  return (
    <>
      <KepalaSitus judul="Galeri">
        {foto.length > 0 ? <p>Keseharian dan kegiatan di asrama. Cerita di baliknya ada di <Link href="/kabar">halaman kabar</Link>.</p>
          : <p>Fotonya sedang disiapkan. Sementara itu, lihat dulu <Link href="/kabar">kabar terbaru</Link>.</p>}
      </KepalaSitus>
      {foto.length > 0 && (
        <div className="s-galeri">
          {foto.map(({ id, foto: f, keterangan }, i) => (
            <figure key={id} style={{ '--r': f.rasio } as React.CSSProperties}>
              <img src={urlGambar(f.path)} srcSet={srcSetGambar(f.path)} sizes={`(max-width: 760px) 92vw, ${Math.min(94, Math.round(f.rasio * 34))}vw`} alt={keterangan || 'Foto kegiatan Baitul Qowwam'}
                width={1200} height={Math.round(1200 / f.rasio)} loading={i < SEGERA ? 'eager' : 'lazy'} decoding="async" />
              {keterangan && <figcaption aria-hidden="true">{keterangan}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
