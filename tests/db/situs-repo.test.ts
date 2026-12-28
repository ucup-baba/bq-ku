import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buatKabar, daftarKabar, hapusKabar, satuKabar, simpanGambar, tarikKabar, terbitkanKabar, ubahKabar } from '@/lib/db/situs-repo';
import type { MasukanKabar } from '@/lib/validation/kabar';

const A = 'gambar/11111111-1111-4111-8111-111111111111', B = 'gambar/22222222-2222-4222-8222-222222222222';
const foto = (path: string) => ({ path, alt: '', x: 50, y: 50, rasio: 1.5 });

/** Rantai kueri palsu: setiap metode mengembalikan dirinya; await menghasilkan `hasil`. */
function rantai(hasil: unknown, catat: unknown[][]) {
  const r: any = new Proxy({}, { get: (_t, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok(hasil) : (...a: unknown[]) => { catat.push([k, ...a]); return r; }) });
  return r;
}
function klien(antrean: unknown[], galatUnggah: ({ message: string } | null)[] = []) {
  const catat: unknown[][] = [], hapus = vi.fn(async (_p: string[]) => ({ error: null })), unggah = vi.fn(async (..._a: unknown[]) => ({ error: galatUnggah.shift() ?? null }));
  return { c: { from: vi.fn(() => rantai(antrean.shift(), catat)), storage: { from: vi.fn(() => ({ remove: hapus, upload: unggah })) } } as any, catat, hapus, unggah };
}
const cari = (catat: unknown[][], metode: string) => catat.find(x => x[0] === metode)?.[1] as Record<string, unknown>;
const ok = (data: unknown) => ({ data, error: null });
const isian = (p: Partial<MasukanKabar> = {}): MasukanKabar => ({ judul: 'Genteng baru', ringkasan: '', isi: 'Ahad pagi kami naik ke atap.', kategori: 'CERITA', sampul: null, tautanVideo: null, penulis: null, ...p });
const baris = (p: object = {}) => ({ id: 'k1', slug: 'genteng-baru', ...isian(), status: 'DRAF', terbitPada: null, izinSantri: null, updatedAt: '2026-12-01T00:00:00Z', ...p });

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-28T03:00:00Z')); });
afterEach(() => { vi.useRealTimers(); });

describe('membaca kabar', () => {
  it('draf di atas, lalu yang terbit dari yang terbaru', async () => {
    const { c } = klien([ok([
      { id: 'lama', status: 'TERBIT', terbitPada: '2026-01-01T00:00:00Z' }, { id: 'draf', status: 'DRAF', terbitPada: null }, { id: 'baru', status: 'TERBIT', terbitPada: '2026-12-01T00:00:00Z' },
    ])]);
    expect((await daftarKabar(c)).map(k => k.id)).toEqual(['draf', 'baru', 'lama']);
  });
  it('alamat yang salah bentuk dan kabar yang sudah dihapus sama-sama 404', async () => {
    await expect(satuKabar(klien([{ data: null, error: { code: '22P02', message: 'uuid' } }]).c, 'x')).rejects.toMatchObject({ status: 404 });
    await expect(satuKabar(klien([ok(null)]).c, 'x')).rejects.toMatchObject({ status: 404 });
  });
  it('migrasi belum dijalankan → 503 dengan pesan yang menyebut migrasinya', async () => {
    await expect(daftarKabar(klien([{ data: null, error: { code: '42P01', message: 'relation does not exist' } }]).c)).rejects.toMatchObject({ status: 503, message: expect.stringContaining('0021') });
  });
});

describe('menyimpan kabar', () => {
  it('alamat dari judul, diberi akhiran bila sudah dipakai; ringkasan kosong diisi dari tulisannya', async () => {
    const { c, catat } = klien([ok([{ id: 'lain', slug: 'genteng-baru' }]), ok(baris())]);
    await buatKabar(c, isian(), 'u1');
    expect(cari(catat, 'insert')).toMatchObject({ slug: 'genteng-baru-2', ringkasan: 'Ahad pagi kami naik ke atap.', createdBy: 'u1' });
    expect(cari(catat, 'insert')).not.toHaveProperty('status');
  });
  it('dua orang menyimpan judul sama bersamaan: dicoba sekali lagi', async () => {
    const bentrok = { data: null, error: { code: '23505', message: 'dup' } };
    const { c, catat } = klien([ok([]), bentrok, ok([{ id: 'lain', slug: 'genteng-baru' }]), ok(baris({ slug: 'genteng-baru-2' }))]);
    await buatKabar(c, isian(), 'u1');
    expect(catat.filter(x => x[0] === 'insert').map(x => (x[1] as { slug: string }).slug)).toEqual(['genteng-baru', 'genteng-baru-2']);
  });
  it('sebelum terbit alamat mengikuti judul, sesudah pernah terbit alamatnya tetap', async () => {
    const draf = klien([ok(baris()), ok([]), ok(baris())]);
    await ubahKabar(draf.c, 'k1', isian({ judul: 'Atap baru' }));
    expect(cari(draf.catat, 'update').slug).toBe('atap-baru');
    const pernah = klien([ok(baris({ terbitPada: '2026-12-01T00:00:00Z' })), ok(baris())]);
    await ubahKabar(pernah.c, 'k1', isian({ judul: 'Atap baru' }));
    expect(cari(pernah.catat, 'update').slug).toBe('genteng-baru');
  });
  it('foto yang tidak dipakai lagi dihapus dari penyimpanan, ketiga ukurannya', async () => {
    const lama = baris({ sampul: foto(A), isi: `Teks\n\n![](${B} 1.5)` }), baru = baris({ sampul: foto(A), isi: 'Teks' });
    const { c, hapus } = klien([ok(lama), ok(baru)]);
    await ubahKabar(c, 'k1', isian());
    expect(hapus).toHaveBeenCalledTimes(1);
    expect(hapus.mock.calls[0][0]).toHaveLength(3);
    expect(hapus.mock.calls[0][0].every(p => p.startsWith(B))).toBe(true);
  });
});

describe('terbit, tarik, hapus', () => {
  it('tulisan kosong tidak bisa diterbitkan, kecuali ada videonya', async () => {
    await expect(terbitkanKabar(klien([ok(baris({ isi: '' }))]).c, 'k1', { izinSantri: 'TIDAK_ADA', tanggal: '2026-12-28' })).rejects.toMatchObject({ status: 400 });
    const { c, catat } = klien([ok(baris({ isi: '', tautanVideo: 'https://youtu.be/abcdefghijk' })), ok(baris())]);
    await terbitkanKabar(c, 'k1', { izinSantri: 'SETUJU', tanggal: '2026-12-28' });
    expect(cari(catat, 'update')).toEqual({ status: 'TERBIT', izinSantri: 'SETUJU', terbitPada: '2026-12-28T03:00:00.000Z' });
  });
  it('ditarik = kembali menjadi draf, tanggal terbitnya disimpan', async () => {
    const { c, catat } = klien([ok(baris())]);
    await tarikKabar(c, 'k1');
    expect(cari(catat, 'update')).toEqual({ status: 'DRAF' });
  });
  it('hanya draf yang bisa dihapus, lengkap dengan fotonya', async () => {
    await expect(hapusKabar(klien([ok(baris({ status: 'TERBIT' }))]).c, 'k1')).rejects.toMatchObject({ status: 409 });
    const { c, hapus } = klien([ok(baris({ sampul: foto(A) })), ok([{ id: 'k1' }])]);
    await hapusKabar(c, 'k1');
    expect(hapus.mock.calls[0][0]).toHaveLength(3);
  });
  it('tidak ada baris yang terhapus (sudah terbit lebih dulu) → fotonya dibiarkan', async () => {
    const { c, hapus } = klien([ok(baris({ sampul: foto(A) })), ok([])]);
    await hapusKabar(c, 'k1');
    expect(hapus).not.toHaveBeenCalled();
  });
});

describe('simpanGambar', () => {
  const isi = [640, 1280, 1920].map(lebar => ({ lebar, webp: Buffer.from('w') }));
  it('satu ukuran gagal → semuanya dibersihkan', async () => {
    const { c, hapus } = klien([], [null, { message: 'putus' }, null]);
    await expect(simpanGambar(c, A, isi)).rejects.toThrow('putus');
    expect(hapus).toHaveBeenCalled();
  });
  it('wadahnya belum ada → pesan migrasi', async () => {
    await expect(simpanGambar(klien([], [{ message: 'Bucket not found' }]).c, A, isi)).rejects.toMatchObject({ status: 503 });
  });
});
