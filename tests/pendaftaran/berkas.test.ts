import { describe, it, expect } from 'vitest';
import { isiCocok, pathBerkasCalon, pathMilikCalon, periksaBerkas, susunBerkasCalon, UKURAN_MAKS } from '@/lib/pendaftaran/berkas';

const UUID = '0f9c1c1e-6b1e-4c2e-9d55-3a4d3f1b2c3d';

describe('periksaBerkas', () => {
  it('foto & PDF sampai 10 MB diterima', () => {
    expect(periksaBerkas({ kategori: 'KARTU_KELUARGA', mime: 'application/pdf', ukuran: UKURAN_MAKS })).toBeNull();
    expect(periksaBerkas({ kategori: 'PAS_FOTO', mime: 'image/jpeg', ukuran: 1 })).toBeNull();
  });
  it('menolak tipe lain, kosong, terlalu besar, dan pas foto PDF', () => {
    expect(periksaBerkas({ kategori: 'SKTM', mime: 'text/html', ukuran: 10 })).toMatch(/JPG/);
    expect(periksaBerkas({ kategori: 'SKTM', mime: 'image/png', ukuran: 0 })).toMatch(/kosong/);
    expect(periksaBerkas({ kategori: 'SKTM', mime: 'image/png', ukuran: UKURAN_MAKS + 1 })).toMatch(/10 MB/);
    expect(periksaBerkas({ kategori: 'PAS_FOTO', mime: 'application/pdf', ukuran: 10 })).toMatch(/Pas foto/);
  });
});

describe('isiCocok', () => {
  it('mengenali JPG, PNG, PDF dari byte awal', () => {
    expect(isiCocok(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg')).toBe(true);
    expect(isiCocok(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'image/png')).toBe(true);
    expect(isiCocok(new TextEncoder().encode('%PDF-1.7'), 'application/pdf')).toBe(true);
  });
  it('HTML yang mengaku JPG ditolak, begitu juga berkas terpotong', () => {
    expect(isiCocok(new TextEncoder().encode('<html>'), 'image/jpeg')).toBe(false);
    expect(isiCocok(new Uint8Array([0xff, 0xd8]), 'image/jpeg')).toBe(false);
    expect(isiCocok(new Uint8Array([0xff, 0xd8, 0xff]), 'text/html')).toBe(false);
  });
});

describe('pathMilikCalon', () => {
  const path = pathBerkasCalon('s1', 'KARTU_KELUARGA', 'image/jpeg', UUID);
  it('path terbitan server dikenali', () => {
    expect(path).toBe(`pendaftaran/s1/kartu_keluarga-${UUID}.jpg`);
    expect(pathMilikCalon(path, 's1', 'KARTU_KELUARGA')).toBe(true);
  });
  it.each([
    ['calon lain', path, 's2', 'KARTU_KELUARGA'],
    ['kategori lain', path, 's1', 'SKTM'],
    ['keluar folder', `pendaftaran/s1/kartu_keluarga-../../surat/x.jpg`, 's1', 'KARTU_KELUARGA'],
    ['folder surat', 'surat/x.png', 's1', 'KARTU_KELUARGA'],
  ] as const)('menolak path %s', (_n, p, id, k) => { expect(pathMilikCalon(p, id, k)).toBe(false); });
});

describe('susunBerkasCalon', () => {
  it('status per berkas; catatan hanya untuk yang perlu diperbaiki', () => {
    const b = susunBerkasCalon([
      { kategori: 'KARTU_KELUARGA', statusVerifikasi: 'VERIFIED', catatanVerifikasi: 'internal' },
      { kategori: 'AKTA_KELAHIRAN', statusVerifikasi: 'NEED_FIX', catatanVerifikasi: 'Buram' },
      { kategori: 'KTP_ORTU', statusVerifikasi: 'PENDING' },
    ], true);
    const s = Object.fromEntries(b.map(x => [x.kategori, x]));
    expect(s.KARTU_KELUARGA).toMatchObject({ status: 'disetujui', catatan: null });
    expect(s.AKTA_KELAHIRAN).toMatchObject({ status: 'perbaiki', catatan: 'Buram' });
    expect(s.KTP_ORTU.status).toBe('menunggu');
    expect(s.SKL_IJAZAH.status).toBe('belum');
    expect(s.PAS_FOTO.status).toBe('menunggu');
  });
});
