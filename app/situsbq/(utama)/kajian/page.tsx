import type { Metadata } from 'next';
import { DaftarKajian } from '@/components/situs-publik/DaftarKajian';
import { KepalaSitus } from '@/components/situs-publik/KepalaSitus';
import { ambilSitus } from '@/lib/situs/data';
import { ambilKajian } from '@/lib/situs/kabar-publik';
import { KANAL } from '@/lib/youtube/api';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Kajian', description: 'Rekaman kajian rutin Baitul Qowwam, bagian terbaru di atas.', alternates: { canonical: '/kajian' },
  ...kartuTautan({ jalur: '/kajian', kartu: 'kajian', alt: 'Kajian Baitul Qowwam' }),
};

export default async function HalamanKajian() {
  const [{ isi }, kajian] = await Promise.all([ambilSitus(), ambilKajian()]);
  return (
    <>
      <KepalaSitus judul={isi.kajian.judul}>{isi.kajian.isi && <p>{isi.kajian.isi}</p>}</KepalaSitus>
      <div className="s-halaman-kajian">
        {kajian.length > 0 && <DaftarKajian kajian={kajian} />}
        <p><a className={kajian.length > 0 ? 's-garis' : 's-pil'} href={isi.kontak.youtube || KANAL}>{kajian.length > 0 ? 'Rekaman yang lebih lama ada di YouTube' : 'Buka rekamannya di YouTube'}</a></p>
      </div>
    </>
  );
}
