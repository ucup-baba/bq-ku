import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Artikel } from '@/components/situs-publik/Artikel';
import { DaftarKajian } from '@/components/situs-publik/DaftarKajian';
import { KabarBeranda } from '@/components/situs-publik/KabarBeranda';
import type { KabarRingkas } from '@/lib/situs/kabar';

const F = 'gambar/11111111-1111-4111-8111-111111111111';
const dasar = { slug: 'genteng', judul: 'Genteng baru', ringkasan: 'Atapnya kembali rapat.', isi: 'Paragraf pertama.', kategori: 'CERITA' as const, sampul: null, tautanVideo: null, terbitPada: '2026-12-27T00:00:00Z', penulis: null };
const halaman = (p: object = {}, cadangan: Parameters<typeof Artikel>[0]['cadangan'] = null) => renderToStaticMarkup(<Artikel kabar={{ ...dasar, ...p }} alamat="https://contoh.test/kabar/genteng" cadangan={cadangan} />);
const hitung = (html: string, cari: string) => html.split(cari).length - 1;

describe('Artikel', () => {
  it('judul, jenis, tanggal, dan ringkasan di atas tulisannya', () => {
    const h = halaman();
    expect(h).toContain('Cerita, <time dateTime="2026-12-27T00:00:00Z">27 Desember 2026</time>');
    expect(h).toContain('<h1>Genteng baru</h1>');
    expect(h).toContain('Atapnya kembali rapat.');
    expect(h).not.toContain('Ditulis oleh');
  });
  it('ringkasan otomatis tidak mengulang paragraf pertama', () => {
    expect(hitung(halaman({ ringkasan: 'Paragraf pertama.' }), 'Paragraf pertama.')).toBe(1);
  });
  it('video yang juga ditempel di tulisannya tampil sekali', () => {
    const tautanVideo = 'https://youtu.be/aaaaaaaaaaa';
    expect(hitung(halaman({ tautanVideo }), 'Putar video')).toBe(1);
    expect(hitung(halaman({ tautanVideo, isi: `Teks.\n\n${tautanVideo}` }), 'Putar video')).toBe(1);
  });
  it('tanpa sampul memakai cuplikan film, kecuali kabarnya berupa video', () => {
    const film = { path: F, alt: '', x: 50, y: 50, rasio: 1.7 };
    expect(halaman({}, film)).toContain(F);
    expect(halaman({ tautanVideo: 'https://youtu.be/aaaaaaaaaaa' }, film)).not.toContain(F);
  });
  it('tulisan tidak bisa menyisipkan HTML atau tautan berbahaya', () => {
    const h = halaman({ isi: '<script>alert(1)</script>\n\n[tekan](javascript:alert(1))' });
    expect(h).not.toContain('<script>');
    expect(h).not.toContain('href="javascript');
  });
});

describe('daftar kajian dan kabar beranda', () => {
  const kajian = (id: string, video: boolean) => ({ id, judul: id, ke: `/kabar/${id}`, terbitPada: dasar.terbitPada, durasi: video ? 2700 : null, video });
  it('ikon putar hanya untuk yang ada videonya', () => {
    const h = renderToStaticMarkup(<DaftarKajian kajian={[kajian('a', true), kajian('b', false)]} />);
    expect(hitung(h, 'M7 3l14 9-14 9z')).toBe(1);
    expect(h).toContain('27 Desember 2026, 45 menit');
  });
  it('kajian tidak ikut di deretan kabar; keduanya kosong = bagiannya tidak tampil', () => {
    const k = (id: string, kategori: KabarRingkas['kategori']) => ({ ...dasar, id, slug: id, judul: `Kabar ${id}`, kategori }) as KabarRingkas;
    const isi = { judul: 'Kajian', isi: '' } as Parameters<typeof KabarBeranda>[0]['isi'];
    const h = renderToStaticMarkup(<KabarBeranda kabar={[k('a', 'KAJIAN'), k('b', 'CERITA')]} kajian={[]} isi={isi} cadangan={null} />);
    expect(h).toContain('Kabar b');
    expect(h).not.toContain('Kabar a');
    expect(renderToStaticMarkup(<KabarBeranda kabar={[]} kajian={[]} isi={isi} cadangan={null} />)).toBe('');
  });
});
