import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tahunSantriBaru } from '@/lib/santri/baru';
import { hitungGender, saringSantri } from '@/lib/santri/filter';

describe('tanda santri baru', () => {
  it('ada sampai 30 Juni tahun masuknya, lalu hilang sendiri', () => {
    const s = { tahunMasuk: 2027, jenjang: 'SMP' };
    expect(tahunSantriBaru(s, '2027-02-14')).toBe(2027);
    expect(tahunSantriBaru(s, '2027-06-30')).toBe(2027);
    expect(tahunSantriBaru(s, '2027-07-01')).toBeNull();
  });
  it('tidak ada untuk santri lama, alumni, atau yang tahunnya kosong', () => {
    expect(tahunSantriBaru({ tahunMasuk: 2025, jenjang: 'SMA' }, '2027-02-14')).toBeNull();
    expect(tahunSantriBaru({ tahunMasuk: null, jenjang: 'SMA' }, '2027-02-14')).toBeNull();
    expect(tahunSantriBaru({ tahunMasuk: 2027, jenjang: 'ALUMNI' }, '2027-02-14')).toBeNull();
  });
});

describe('saringan santri baru', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2027-02-20T05:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });
  it('hanya menampilkan dan menghitung santri baru', () => {
    const dasar = { nik: '', sekolahSekarang: '', jenisKelamin: 'IKHWAN', jenjang: 'SMP' };
    const list = [{ ...dasar, namaLengkap: 'Lama', tahunMasuk: 2025 }, { ...dasar, namaLengkap: 'Baru', tahunMasuk: 2027 }];
    expect(saringSantri(list, { q: '', gender: 'SEMUA', jenjang: 'SEMUA', baru: true }).map(s => s.namaLengkap)).toEqual(['Baru']);
    expect(hitungGender(list, '', 'SEMUA', true).SEMUA).toBe(1);
    expect(hitungGender(list, '', 'SEMUA').SEMUA).toBe(2);
  });
});
