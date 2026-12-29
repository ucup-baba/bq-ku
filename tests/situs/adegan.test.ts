import { describe, it, expect } from 'vitest';
import { adeganFilm, BENDA_BAWAAN, filmPenuh, geserMotto, KETUKAN, kemajuanFilm, lamaAdegan, susunSuara } from '@/lib/situs/adegan';

const LAYAR = [
  { nama: 'laptop', layar: { lebar: 1440, tinggi: 900 }, titik: { x: 610, y: 170, r: 28 }, hp: false },
  { nama: 'layar lebar', layar: { lebar: 2560, tinggi: 1080 }, titik: { x: 900, y: 200, r: 34 }, hp: false },
  { nama: 'HP', layar: { lebar: 390, tinggi: 844 }, titik: { x: 60, y: 300, r: 18 }, hp: true },
  { nama: 'HP kecil', layar: { lebar: 320, tinggi: 568 }, titik: { x: 48, y: 210, r: 13 }, hp: true },
];

describe.each(LAYAR)('adeganFilm di $nama', ({ layar, titik, hp }) => {
  const benda = BENDA_BAWAAN[hp ? 'hp' : 'luas'];
  const di = (q: number) => adeganFilm(layar, titik, benda, hp, q);

  it('mulai tepat di titik huruf: letak dan besarnya sama', () => {
    const a = di(0);
    expect(a.x).toBeCloseTo(titik.x, 5);
    expect(a.y).toBeCloseTo(titik.y, 5);
    expect(a.jari).toBeCloseTo(titik.r, 5);
    expect(benda.r * a.lebar * a.skala).toBeCloseTo(titik.r, 5);
  });
  it('berakhir memenuhi layar tanpa celah', () => {
    const a = di(1);
    expect(a.skala).toBeCloseTo(1, 5);
    expect(a.kiri).toBeLessThanOrEqual(0.001);
    expect(a.atas).toBeLessThanOrEqual(0.001);
    expect(a.kiri + a.lebar).toBeGreaterThanOrEqual(layar.lebar - 0.001);
    expect(a.atas + a.tinggi).toBeGreaterThanOrEqual(layar.tinggi - 0.001);
    for (const [sx, sy] of [[0, 0], [layar.lebar, 0], [0, layar.tinggi], [layar.lebar, layar.tinggi]]) {
      expect(Math.hypot(sx - a.x, sy - a.y)).toBeLessThanOrEqual(a.jari);
    }
  });
  it('lingkarannya hanya membesar, dan tidak pernah menampakkan tepi gambar di dalam layar', () => {
    let lama = 0;
    for (let q = 0; q <= 1.0001; q += 0.05) {
      const a = di(q);
      expect(a.jari).toBeGreaterThanOrEqual(lama - 1e-6);
      lama = a.jari;
      const kanan = a.kiri + a.lebar * a.skala, bawah = a.atas + a.tinggi * a.skala;
      expect(Math.max(0, a.x - a.jari)).toBeGreaterThanOrEqual(a.kiri - 0.01);
      expect(Math.max(0, a.y - a.jari)).toBeGreaterThanOrEqual(a.atas - 0.01);
      expect(Math.min(layar.lebar, a.x + a.jari)).toBeLessThanOrEqual(kanan + 0.01);
      expect(Math.min(layar.tinggi, a.y + a.jari)).toBeLessThanOrEqual(bawah + 0.01);
    }
  });
});

describe('hitungan lain', () => {
  it('benda di tepi gambar tidak menghasilkan jari-jari nol', () => {
    const a = adeganFilm({ lebar: 1440, tinggi: 900 }, { x: 600, y: 170, r: 28 }, { x: 0, y: 0, r: 0.05, rasio: 1.77 }, false, 0.65);
    expect(a.jari).toBeGreaterThan(0);
    expect(Number.isFinite(a.skala)).toBe(true);
  });
  it('film tegak di layar lebar tetap menutup layar', () => {
    const f = filmPenuh({ lebar: 1440, tinggi: 900 }, { x: 0.5, y: 0.5, r: 0.1, rasio: 0.6 }, false);
    expect(f.lebar).toBe(1440);
    expect(f.tinggi).toBeGreaterThanOrEqual(900);
  });
  it('kutipan baru muncul setelah film penuh', () => {
    expect(kemajuanFilm(0).q).toBe(0);
    expect(kemajuanFilm(0.8)).toEqual({ q: 1, kutipan: 0 });
    expect(kemajuanFilm(1)).toEqual({ q: 1, kutipan: 1 });
  });
  it('motto mulai dari tengah layar dan berakhir saat ujungnya terlihat', () => {
    expect(geserMotto(1000, 3000, 0)).toBe(500);
    expect(geserMotto(1000, 3000, 1)).toBe(-2000);
    expect(geserMotto(1000, 600, 1)).toBeCloseTo(0);
  });
  it('pembuka sekitar 9 detik dan jumlah potongannya mengikuti jumlah kata', () => {
    expect(lamaAdegan(5)).toEqual([1900, 950, 1900, 950, 950, 950, 950, 950]);
    expect(lamaAdegan(1)).toEqual([1900, 950, 1900, 950]);
    expect(lamaAdegan(5).reduce((a, b) => a + b)).toBeLessThan(10_000);
  });
  it.each([1, 2, 3, 4, 5, 6, 8])('nada penutup musik jatuh tepat saat "apa saja" muncul (%i kata)', kata => {
    const bagian = susunSuara(kata, 14), akhir = bagian[bagian.length - 1];
    const usai = lamaAdegan(kata).reduce((a, b) => a + b) / 1000;
    // Nada penutupnya ada di ketukan ke-20 berkas musik.
    expect(akhir.pada + 20 * KETUKAN / 1000 - akhir.dari).toBeCloseTo(usai, 6);
    expect(bagian[0]).toMatchObject({ pada: 0, dari: 0 });
    for (const b of bagian) { expect(b.lama).toBeGreaterThan(0); expect(b.dari + b.lama).toBeLessThanOrEqual(14 + 1e-6); }
    if (bagian[1]) expect(bagian[1].pada).toBeCloseTo(bagian[0].lama, 6);
  });
});
