import { describe, it, expect } from 'vitest';
import { judulKartu, kartuTautan, potongFoto } from '@/lib/situs/tautan';

describe('kartuTautan', () => {
  it('halaman biasa memakai kartu besar dan tetap membawa nama situs', () => {
    const m = kartuTautan({ jalur: '/donasi', kartu: 'donasi', alt: 'Donasi' });
    expect(m.openGraph).toMatchObject({ siteName: 'Baitul Qowwam', locale: 'id_ID', type: 'website', url: '/donasi', images: [{ url: '/kartu/donasi?v=2', width: 1200, height: 630, type: 'image/jpeg' }] });
    expect(m.twitter).toMatchObject({ card: 'summary_large_image' });
    expect(m.openGraph).not.toHaveProperty('title');
  });
  it('kabar memakai judulnya sendiri dan alamat gambar yang berubah menurut versi', () => {
    const m = kartuTautan({ jalur: '/kabar/a', kartu: 'kabar/a', alt: 'A', judul: 'A', terbit: '2026-07-20T00:00:00Z', versi: 'abc' });
    expect(m.openGraph).toMatchObject({ title: 'A', type: 'article', publishedTime: '2026-07-20T00:00:00Z', images: [{ url: '/kartu/kabar/a?v=2-abc' }] });
  });
});

it('kartuTautan menerima alamat lengkap untuk halaman di luar situs', () => {
  expect(kartuTautan({ jalur: 'https://a.id/x', kartu: 'https://a.id/x/kartu', alt: 'X', versi: '1' }).openGraph).toMatchObject({ images: [{ url: 'https://a.id/x/kartu?v=2-1' }] });
});

describe('judulKartu', () => {
  it('judul pendek tidak diubah', () => expect(judulKartu('Santri BQ')).toBe('Santri BQ'));
  it('dipotong di batas kata tanpa tanda baca menggantung', () => {
    expect(judulKartu('Panti bukan tempat tinggal: BQ ikut', 30)).toBe('Panti bukan tempat tinggal…');
    expect(judulKartu('a'.repeat(40), 10)).toBe(`${'a'.repeat(10)}…`);
  });
});

describe('potongFoto', () => {
  it('memotong sesuai bentuk kartu di sekitar bagian penting', () => {
    expect(potongFoto(1200, 1200, { x: 0.5, y: 0.5 })).toEqual({ left: 0, top: 285, width: 1200, height: 630 });
  });
  it('tidak pernah keluar dari foto', () => {
    for (const [l, t] of [[1920, 1082], [480, 360], [600, 1900], [1921, 1009]]) for (const x of [0, 0.4, 1]) for (const y of [0, 1]) for (const besar of [1, 1.18]) {
      const p = potongFoto(l, t, { x, y, diX: 0.8, besar });
      expect(p.left).toBeGreaterThanOrEqual(0); expect(p.top).toBeGreaterThanOrEqual(0);
      expect(p.left + p.width).toBeLessThanOrEqual(l); expect(p.top + p.height).toBeLessThanOrEqual(t);
    }
  });
  it('menggeser bagian penting ke letak yang diminta', () => {
    const p = potongFoto(1920, 1082, { x: 0.683, y: 0.455, diX: 0.8, besar: 1.18 });
    expect((0.683 * 1920 - p.left) / p.width).toBeCloseTo(0.8, 2);
  });
});
