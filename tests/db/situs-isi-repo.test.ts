import { describe, expect, it, vi } from 'vitest';
import { hapusFoto, tambahFoto, ubahFoto, urutkanGaleri } from '@/lib/db/situs-galeri-repo';
import { ambilIsi, berkasDalam, simpanBagian, simpanRekening } from '@/lib/db/situs-isi-repo';

const id = (n: number) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const A = `gambar/${id(1)}`, B = `gambar/${id(2)}`, FILM = `film/${id(3)}.mp4`, Q = `rekening/${id(4)}`;
const foto = (path: string) => ({ path, alt: '', x: 50, y: 50, rasio: 1.5 });
const ok = (data: unknown) => ({ data, error: null });

function klien(antrean: unknown[], rpc: unknown = ok(true)) {
  const catat: unknown[][] = [], hapus = vi.fn(async (_p: string[]) => ({ error: null }));
  const rantai = (hasil: unknown): any => { const r: any = new Proxy({}, { get: (_t, k) => (k === 'then' ? (f: (v: unknown) => void) => f(hasil) : (...a: unknown[]) => { catat.push([k, ...a]); return r; }) }); return r; };
  return { c: { from: () => rantai(antrean.shift()), rpc: vi.fn(async () => rpc), storage: { from: () => ({ remove: hapus }) } } as any, catat, hapus };
}
const tersimpan = (situs: object, situs_rekening: object = {}) => ok([{ kunci: 'situs', nilai: situs }, { kunci: 'situs_rekening', nilai: situs_rekening }]);
const terhapus = (h: ReturnType<typeof klien>['hapus']) => h.mock.calls.flatMap(x => x[0]);

describe('isi halaman', () => {
  it('sebelum migrasi: pesan yang menyebut migrasinya', async () => {
    await expect(ambilIsi(klien([ok([])]).c)).rejects.toMatchObject({ status: 503, message: expect.stringContaining('0021') });
  });
  it('menemukan foto dan film sedalam apa pun, dan hanya itu', () => {
    expect(berkasDalam({ a: [{ foto: foto(A) }], b: { video: FILM }, c: 'gambar/bukan', d: null, e: 3 })).toEqual([A, FILM]);
  });
  it('foto yang diganti dibersihkan, yang masih dipakai bagian lain tidak', async () => {
    const { c, hapus } = klien([tersimpan({ sekilas: { foto: foto(A) }, motto: { foto: foto(B) }, film: { luas: { foto: foto(B), video: FILM } } })]);
    await simpanBagian(c, 'sekilas', { foto: null });
    expect(c.rpc).toHaveBeenCalledWith('simpan_isi_situs', { p_bagian: 'sekilas', p_nilai: { foto: null } });
    expect(terhapus(hapus).every(p => p.startsWith(A))).toBe(true);
    expect(hapus).toHaveBeenCalled();
    const lain = klien([tersimpan({ motto: { foto: foto(B) }, film: { luas: { foto: foto(B), video: FILM } } })]);
    await simpanBagian(lain.c, 'film', { luas: null });
    expect(terhapus(lain.hapus)).toEqual([FILM]);
  });
  it('ditolak database → 403, dan tidak ada berkas yang dihapus', async () => {
    const { c, hapus } = klien([tersimpan({ sekilas: { foto: foto(A) } })], ok(false));
    await expect(simpanBagian(c, 'sekilas', { foto: null })).rejects.toMatchObject({ status: 403 });
    expect(hapus).not.toHaveBeenCalled();
  });
  it('rekening: mencatat siapa yang mengubah, QRIS lama dibuang; nol baris berarti ditolak', async () => {
    const { c, catat, hapus } = klien([tersimpan({}, { rekening: [], qris: foto(Q) }), ok([{ kunci: 'situs_rekening' }])]);
    await simpanRekening(c, { rekening: [], qris: null }, 'u1');
    expect(catat.find(x => x[0] === 'update')?.[1]).toMatchObject({ updatedBy: 'u1', nilai: { rekening: [], qris: null } });
    expect(terhapus(hapus).every(p => p.startsWith(Q))).toBe(true);
    await expect(simpanRekening(klien([tersimpan({}), ok([])]).c, { rekening: [], qris: null }, 'u1')).rejects.toMatchObject({ status: 403 });
  });
});

describe('galeri', () => {
  it('foto baru masuk paling depan dan belum tampil', async () => {
    const { c, catat } = klien([ok([{ urutan: -3 }]), ok({ id: 'x' })]);
    await tambahFoto(c, foto(A), 'u1');
    expect(catat.find(x => x[0] === 'insert')?.[1]).toEqual({ foto: foto(A), urutan: -4, createdBy: 'u1' });
  });
  it('foto yang sudah dihapus orang lain → 404', async () => {
    await expect(ubahFoto(klien([ok(null)]).c, 'x', { keterangan: 'a' })).rejects.toMatchObject({ status: 404 });
    await expect(hapusFoto(klien([ok([])]).c, 'x')).rejects.toMatchObject({ status: 404 });
  });
  it('menghapus foto ikut menghapus berkasnya', async () => {
    const { c, hapus } = klien([ok([{ foto: foto(A) }])]);
    await hapusFoto(c, 'x');
    expect(terhapus(hapus).length).toBeGreaterThan(0);
    expect(terhapus(hapus).every(p => p.startsWith(A))).toBe(true);
  });
  it('urutan: hanya baris yang berubah ditulis, id asing diabaikan', async () => {
    const { c, catat } = klien([ok([{ id: 'a', urutan: 0 }, { id: 'b', urutan: 1 }, { id: 'c', urutan: 2 }]), ok(null), ok(null)]);
    await urutkanGaleri(c, ['a', 'c', 'b', 'asing']);
    expect(catat.filter(x => x[0] === 'update').map(x => x[1])).toEqual([{ urutan: 1 }, { urutan: 2 }]);
  });
});
