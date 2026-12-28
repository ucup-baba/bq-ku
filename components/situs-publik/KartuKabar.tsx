import Link from 'next/link';
import type { Foto } from '@/lib/situs/isi';
import { tanggalKabar, type KabarRingkas } from '@/lib/situs/kabar';
import { gambarYoutube, idYoutube } from '@/lib/youtube/alamat';
import { GambarSitus } from './GambarSitus';

/** Sampul kabar; tanpa foto memakai gambar videonya, lalu cuplikan film beranda. */
export function SampulKabar({ kabar, cadangan, sizes, alt, segera }: { kabar: KabarRingkas; cadangan: Foto | null; sizes: string; alt?: string; segera?: boolean }) {
  const video = kabar.tautanVideo ? idYoutube(kabar.tautanVideo) : null;
  if (kabar.sampul) return <GambarSitus foto={kabar.sampul} sizes={sizes} alt={alt} segera={segera} />;
  if (video) return <img src={gambarYoutube(video)} alt="" loading={segera ? 'eager' : 'lazy'} decoding="async" />;
  return cadangan ? <GambarSitus foto={cadangan} sizes={sizes} alt="" segera={segera} /> : null;
}

/** Judulnya tautan yang bidang tekannya selebar kartu; gambar tidak menjadi tautan kedua. */
export function KartuKabar({ kabar, cadangan, besar, judulSebagai: Judul = 'h3', segera }: {
  kabar: KabarRingkas; cadangan: Foto | null; besar?: boolean; judulSebagai?: 'h2' | 'h3'; segera?: boolean;
}) {
  return (
    <article className={`s-berita ${besar ? 'besar' : ''}`}>
      <div className="s-bk"><SampulKabar kabar={kabar} cadangan={cadangan} alt="" sizes={besar ? '(min-width: 761px) 64vw, 92vw' : '(min-width: 761px) 31vw, 92vw'} segera={segera} /></div>
      <p>{tanggalKabar(kabar.terbitPada)}</p>
      <Judul><Link href={`/kabar/${kabar.slug}`}>{kabar.judul}</Link></Judul>
      {besar && kabar.ringkasan && <p>{kabar.ringkasan}</p>}
    </article>
  );
}
