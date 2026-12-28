import { describe, expect, it } from 'vitest';
import { gabungKajian } from '@/lib/situs/kajian';
import type { KabarRingkas } from '@/lib/situs/kabar';
import type { Video } from '@/lib/youtube/video';

const video = (id: string, terbitAt: string, durasi = 3600): Video => ({ id, judul: `Video ${id}`, thumbnail: '', terbitAt, durasi });
const kabar = (id: string, p: Partial<KabarRingkas> = {}): KabarRingkas =>
  ({ id, slug: id, judul: `Tulisan ${id}`, ringkasan: '', kategori: 'KAJIAN', sampul: null, tautanVideo: null, terbitPada: '2026-12-10T00:00:00Z', ...p }) as KabarRingkas;

describe('gabungKajian', () => {
  it('video kanal dan tulisan kajian berurutan dari yang terbaru, cuplikan pendek dan kabar biasa tidak ikut', () => {
    const h = gabungKajian([kabar('a'), kabar('b', { kategori: 'KEGIATAN' })], [video('aaaaaaaaaaa', '2026-12-20T00:00:00Z'), video('bbbbbbbbbbb', '2026-12-25T00:00:00Z', 45)]);
    expect(h.map(k => k.judul)).toEqual(['Video aaaaaaaaaaa', 'Tulisan a']);
    expect(h[0].ke).toContain('aaaaaaaaaaa');
  });
  it('video yang juga ditulis di dasbor tampil sekali, lewat halaman tulisannya, dengan durasi dari YouTube', () => {
    const h = gabungKajian([kabar('a', { tautanVideo: 'https://youtu.be/aaaaaaaaaaa' })], [video('aaaaaaaaaaa', '2026-12-09T00:00:00Z', 1800)]);
    expect(h).toEqual([{ id: 'a', judul: 'Tulisan a', ke: '/kabar/a', terbitPada: '2026-12-10T00:00:00Z', durasi: 1800, video: true }]);
  });
  it('tulisan tanpa video ditandai, supaya ikonnya bukan tombol putar', () => {
    expect(gabungKajian([kabar('a')], [])[0]).toMatchObject({ video: false, durasi: null });
  });
});
