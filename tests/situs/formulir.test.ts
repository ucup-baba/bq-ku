import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { KELOMPOK_ISI, SUSUNAN, SUSUNAN_REKENING, yangKurang, type Kolom } from '@/lib/situs/formulir';
import { BAGIAN_ISI, ISI_BAWAAN, REKENING_KOSONG } from '@/lib/situs/isi';
import { isiSitusSchema, rekeningSitusSchema } from '@/lib/validation/situs';

/** Bentuk JSON skema, supaya formulir bisa dibandingkan dengannya tanpa menyalin aturannya. */
const bentuk = (s: z.ZodType) => z.toJSONSchema(s, { io: 'input', unrepresentable: 'any' }) as any;
const samakan = (kolom: Kolom[], s: any, di: string) => {
  expect(kolom.map(k => k.nama).sort(), di).toEqual(Object.keys(s.properties).sort());
  for (const k of kolom) {
    const p = s.properties[k.nama], sini = `${di}.${k.nama}`;
    if (k.jenis === 'daftar' || k.jenis === 'butir') batas(k, p, sini);
    if ('maks' in k && k.jenis !== 'butir' && p.maxLength) expect(k.maks, sini).toBeLessThanOrEqual(p.maxLength);
  }
};
const batas = (k: Kolom & { jenis: 'daftar' | 'butir' }, p: any, di: string) => {
  expect([k.min, k.banyak], di).toEqual([p.minItems ?? 0, p.maxItems]);
  if (k.jenis === 'butir') { if (p.items.maxLength) expect(k.maks, di).toBeLessThanOrEqual(p.items.maxLength); return; }
  samakan(k.kolom, p.items, di);
  expect(Object.keys(k.kosong).sort(), `${di} (kosong)`).toEqual(k.kolom.map(x => x.nama).sort());
  expect(k.kolom.map(x => x.nama)).toContain(k.judul);
};

describe('susunan formulir isi halaman', () => {
  it.each(BAGIAN_ISI)('%s: semua isian skema bisa diubah, dengan batas yang sama', b => {
    const { kolom } = SUSUNAN[b], s = bentuk(isiSitusSchema.shape[b]);
    if (Array.isArray(kolom)) samakan(kolom, s, b); else batas(kolom, s, b);
  });
  it('rekening juga lengkap', () => samakan(SUSUNAN_REKENING.kolom as Kolom[], bentuk(rekeningSitusSchema), 'rekening'));
  it('setiap bagian muncul tepat sekali di daftar', () => {
    expect(KELOMPOK_ISI.flatMap(k => k.bagian).sort()).toEqual([...BAGIAN_ISI].sort());
  });
  it('menunjukkan yang masih kosong, dan diam bila sudah diisi', () => {
    const k = yangKurang(ISI_BAWAAN, REKENING_KOSONG);
    expect(k.kontak).toMatch(/WhatsApp/);
    expect(k.rekening).toMatch(/transfer/);
    expect(yangKurang({ ...ISI_BAWAAN, kontak: { ...ISI_BAWAAN.kontak, wa: '6281200000000' } }, { rekening: [{ bank: 'A', nomor: '1234567', nama: 'B' }], qris: null })).toMatchObject({ kontak: undefined, rekening: undefined });
  });
});
