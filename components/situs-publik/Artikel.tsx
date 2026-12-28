import type { Foto } from '@/lib/situs/isi';
import { NAMA_KATEGORI, tanggalKabar, type Kabar } from '@/lib/situs/kabar';
import { bacaTulisan, ringkasanDari } from '@/lib/situs/tulisan';
import { idYoutube } from '@/lib/youtube/alamat';
import { Bagikan } from './Bagikan';
import { Merek } from './Huruf';
import { SampulKabar } from './KartuKabar';
import { Tulisan } from './Tulisan';
import { VideoSitus } from './VideoSitus';

/** Satu kabar. Dipakai halaman situs dan pratinjau di dasbor, jadi yang dilihat Humas sama dengan yang tayang. */
export function Artikel({ kabar, alamat, cadangan }: { kabar: Omit<Kabar, 'id' | 'updatedAt'>; alamat: string | null; cadangan: Foto | null }) {
  const video = kabar.tautanVideo ? idYoutube(kabar.tautanVideo) : null;
  const adaSampul = !!kabar.sampul || (!video && !!cadangan);
  // Ringkasan otomatis sama dengan paragraf pertama, dan video di atas bisa saja ditempel lagi di tulisannya: cukup sekali.
  const teras = kabar.ringkasan === ringkasanDari(kabar.isi) ? '' : kabar.ringkasan;
  const videoDiAtas = video && !bacaTulisan(kabar.isi).some(b => b.jenis === 'video' && b.id === video);
  return (
    <article>
      <header className="s-kepala-artikel">
        <Merek />
        <p className="s-rincian">{NAMA_KATEGORI[kabar.kategori]}, <time dateTime={kabar.terbitPada}>{tanggalKabar(kabar.terbitPada)}</time></p>
        <h1>{kabar.judul}</h1>
        {teras && <p className="s-teras">{teras}</p>}
      </header>
      {adaSampul && <div className="s-sampul"><SampulKabar kabar={{ ...kabar, id: '' }} cadangan={cadangan} sizes="94vw" segera /></div>}
      <div className="s-badan">
        <div className="s-samping">
          {kabar.penulis && <p>Ditulis oleh {kabar.penulis}</p>}
          {alamat && <Bagikan judul={kabar.judul} alamat={alamat} />}
        </div>
        <div>
          {videoDiAtas && <VideoSitus id={video} judul={kabar.judul} />}
          {kabar.isi && <Tulisan teks={kabar.isi} judul={kabar.judul} />}
          {kabar.tautanVideo && !video && <p className="s-tulisan"><a className="s-pil" href={kabar.tautanVideo}>Tonton videonya</a></p>}
        </div>
      </div>
    </article>
  );
}
