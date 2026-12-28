import { describe, expect, it } from 'vitest';
import { slugBebas, slugDari, statusTayang, tanggalIsian, tanggalKabar, waktuTerbit } from '@/lib/situs/kabar';
import { kabarSchema, terbitkanSchema } from '@/lib/validation/kabar';
import { idYoutube } from '@/lib/youtube/alamat';

describe('slug', () => {
  it('dari judul: huruf kecil, tanpa tanda, tidak berakhir di tengah kata', () => {
    expect(slugDari('15 Santri Baru Datang, dari Sleman & Bantul!')).toBe('15-santri-baru-datang-dari-sleman-bantul');
    expect(slugDari('Shalat Jum’at di Masjid')).toBe('shalat-jumat-di-masjid');
    expect(slugDari('satu dua tiga empat', 12)).toBe('satu-dua');
    expect(slugDari('الإحياء')).toBe('kabar');
  });
  it('mencari akhiran yang belum dipakai', () => {
    expect(slugBebas('a', [])).toBe('a');
    expect(slugBebas('a', ['a', 'a-2', 'a-b'])).toBe('a-3');
  });
});

describe('waktu terbit (WIB)', () => {
  const kini = new Date('2026-12-28T18:30:00Z'); // 29 Desember pukul 01.30 WIB
  it('hari ini = sekarang, hari lain = pukul 07.00 WIB', () => {
    expect(tanggalIsian(kini)).toBe('2026-12-29');
    expect(waktuTerbit('2026-12-29', kini)).toBe(kini.toISOString());
    expect(waktuTerbit('2026-12-20', kini)).toBe('2026-12-20T00:00:00.000Z');
  });
  it('tanggal yang tidak diubah mempertahankan jamnya', () => {
    expect(waktuTerbit('2026-12-20', kini, '2026-12-20T09:15:00.000Z')).toBe('2026-12-20T09:15:00.000Z');
  });
  it('status tayang mengikuti waktunya', () => {
    expect(statusTayang({ status: 'DRAF', terbitPada: '2026-01-01T00:00:00Z' }, kini)).toBe('DRAF');
    expect(statusTayang({ status: 'TERBIT', terbitPada: '2026-01-01T00:00:00Z' }, kini)).toBe('TAYANG');
    expect(statusTayang({ status: 'TERBIT', terbitPada: '2027-01-01T00:00:00Z' }, kini)).toBe('TERJADWAL');
    expect(tanggalKabar('2026-12-28T18:30:00Z')).toBe('29 Desember 2026');
  });
});

describe('skema kabar', () => {
  const dasar = { judul: ' Kerja bakti ', kategori: 'KEGIATAN' };
  it('kolom kosong dinormalkan', () => {
    expect(kabarSchema.parse({ ...dasar, tautanVideo: ' ', penulis: '' })).toEqual({
      judul: 'Kerja bakti', kategori: 'KEGIATAN', ringkasan: '', isi: '', sampul: null, tautanVideo: null, penulis: null,
    });
  });
  it('menolak video tanpa https, kategori asing, dan judul kosong', () => {
    expect(kabarSchema.safeParse({ ...dasar, tautanVideo: 'javascript:alert(1)' }).success).toBe(false);
    expect(kabarSchema.safeParse({ ...dasar, kategori: 'IKLAN' }).success).toBe(false);
    expect(kabarSchema.safeParse({ ...dasar, judul: '  ' }).success).toBe(false);
  });
  it('tidak bisa terbit sebelum pertanyaan izin dijawab', () => {
    expect(terbitkanSchema.safeParse({ tanggal: '2026-12-29' }).success).toBe(false);
    expect(terbitkanSchema.safeParse({ tanggal: '2026-13-40', izinSantri: 'SETUJU' }).success).toBe(false);
    expect(terbitkanSchema.safeParse({ tanggal: '2026-12-29', izinSantri: 'TIDAK_ADA' }).success).toBe(true);
  });
});

describe('idYoutube', () => {
  it('mengenali semua bentuk alamat', () => {
    for (const a of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://youtu.be/dQw4w9WgXcQ', 'https://m.youtube.com/live/dQw4w9WgXcQ?si=x', 'https://youtube.com/shorts/dQw4w9WgXcQ']) {
      expect(idYoutube(a)).toBe('dQw4w9WgXcQ');
    }
    for (const a of ['https://youtube.com/@kanal', 'https://contoh.org/watch?v=dQw4w9WgXcQ', 'bukan alamat', 'https://youtu.be/pendek']) expect(idYoutube(a)).toBeNull();
  });
});
