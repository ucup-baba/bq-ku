import { alamatYoutube, idYoutube } from '@/lib/youtube/alamat';
import { pisahVideo, type Video } from '@/lib/youtube/video';
import type { KabarRingkas } from './kabar';

export type BarisKajian = { id: string; judul: string; ke: string; terbitPada: string; durasi: number | null; video: boolean };

/**
 * Video kajian di kanal YouTube muncul sendiri. Yang juga ditulis di dasbor memakai halaman tulisannya,
 * jadi video yang sama tidak tampil dua kali.
 */
export function gabungKajian(kabar: KabarRingkas[], video: Video[]): BarisKajian[] {
  const tulisan = kabar.filter(k => k.kategori === 'KAJIAN');
  const { kajian } = pisahVideo(video);
  const durasi = new Map(kajian.map(v => [v.id, v.durasi]));
  const sudahDitulis = new Set(tulisan.map(k => k.tautanVideo && idYoutube(k.tautanVideo)));
  return [
    ...tulisan.map(k => ({
      id: k.id, judul: k.judul, ke: `/kabar/${k.slug}`, terbitPada: k.terbitPada, durasi: durasi.get(idYoutube(k.tautanVideo ?? '') ?? '') ?? null, video: !!k.tautanVideo,
    })),
    ...kajian.filter(v => !sudahDitulis.has(v.id)).map(v => ({ id: v.id, judul: v.judul, ke: alamatYoutube(v.id), terbitPada: v.terbitAt, durasi: v.durasi, video: true })),
  ].sort((a, b) => Date.parse(b.terbitPada) - Date.parse(a.terbitPada));
}
