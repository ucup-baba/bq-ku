// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import sharp, { type Metadata } from 'sharp';

const repo = vi.hoisted(() => ({ daftarKabar: vi.fn(), buatKabar: vi.fn(), satuKabar: vi.fn(), ubahKabar: vi.fn(), hapusKabar: vi.fn(), terbitkanKabar: vi.fn(), tarikKabar: vi.fn(), simpanGambar: vi.fn() }));
const requireRoom = vi.hoisted(() => vi.fn());
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db/situs-repo', () => repo);
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('@/lib/auth/session', () => ({
  requireRoom: (...a: unknown[]) => requireRoom(...a),
  authErrorResponse: (e: unknown) => (e instanceof Error && e.message === 'FORBIDDEN' ? Response.json({ error: 'Tidak punya akses' }, { status: 403 }) : null),
}));

import * as kabar from '@/app/api/situs/kabar/route';
import * as satu from '@/app/api/situs/kabar/[id]/route';
import * as terbit from '@/app/api/situs/kabar/[id]/terbit/route';
import * as gambar from '@/app/api/situs/gambar/route';
import { GalatSitus } from '@/lib/situs/api';
import { LEBAR_GAMBAR } from '@/lib/situs/gambar';

const json = (isi: unknown) => ({ json: async () => isi }) as never;
const konteks = { params: Promise.resolve({ id: 'k1' }) };
const isian = { judul: 'Genteng baru', kategori: 'CERITA', isi: 'Teks', tautanVideo: '', penulis: ' ' };

beforeEach(() => {
  Object.values(repo).forEach(f => f.mockReset());
  revalidatePath.mockReset();
  requireRoom.mockReset().mockResolvedValue({ user: { id: 'u1', roles: ['HUMAS'] }, supabase: 'sb' });
});

describe('API kabar', () => {
  it('semua pintu meminta bagian Website', async () => {
    requireRoom.mockRejectedValue(new Error('FORBIDDEN'));
    const jawaban = await Promise.all([
      kabar.GET(), kabar.POST(json(isian)), satu.GET(json({}), konteks), satu.PATCH(json(isian), konteks), satu.DELETE(json({}), konteks),
      terbit.POST(json({}), konteks), terbit.DELETE(json({}), konteks), gambar.POST({ formData: async () => new FormData() } as never),
    ]);
    expect(jawaban.map(r => r.status)).toEqual(Array(8).fill(403));
    expect(requireRoom.mock.calls.every(a => a[0] === 'situs')).toBe(true);
    for (const f of Object.values(repo)) expect(f).not.toHaveBeenCalled();
  });
  it('kabar baru: isian dirapikan, tersimpan sebagai draf, situs tidak disegarkan', async () => {
    repo.buatKabar.mockResolvedValue({ id: 'k1', status: 'DRAF' });
    const res = await kabar.POST(json({ ...isian, status: 'TERBIT', createdBy: 'orang-lain' }));
    expect(res.status).toBe(201);
    expect(repo.buatKabar).toHaveBeenCalledWith('sb', { judul: 'Genteng baru', kategori: 'CERITA', isi: 'Teks', ringkasan: '', sampul: null, tautanVideo: null, penulis: null }, 'u1');
    expect(revalidatePath).not.toHaveBeenCalled();
  });
  it('isian salah → 400 dengan nama bidangnya', async () => {
    for (const [salah, bidang] of [[{ judul: '' }, 'judul'], [{ kategori: 'GOSIP' }, 'kategori'], [{ tautanVideo: 'javascript:alert(1)' }, 'tautanVideo']] as const) {
      const res = await kabar.POST(json({ ...isian, ...salah }));
      expect(res.status).toBe(400);
      expect(Object.keys((await res.json()).fields)).toEqual([bidang]);
    }
  });
  it('mengubah kabar yang tayang menyegarkan situs, mengubah draf tidak', async () => {
    repo.ubahKabar.mockResolvedValueOnce({ status: 'DRAF' }).mockResolvedValueOnce({ status: 'TERBIT' });
    await satu.PATCH(json(isian), konteks);
    expect(revalidatePath).not.toHaveBeenCalled();
    await satu.PATCH(json(isian), konteks);
    expect(revalidatePath).toHaveBeenCalledWith('/situsbq', 'layout');
  });
  it('terbit wajib menjawab soal santri; terbit dan tarik menyegarkan situs', async () => {
    expect((await terbit.POST(json({ tanggal: '2026-12-28' }), konteks)).status).toBe(400);
    expect((await terbit.POST(json({ izinSantri: 'SETUJU', tanggal: '2026-13-40' }), konteks)).status).toBe(400);
    expect(repo.terbitkanKabar).not.toHaveBeenCalled();
    repo.terbitkanKabar.mockResolvedValue({ status: 'TERBIT' });
    expect((await terbit.POST(json({ izinSantri: 'SETUJU', tanggal: '2026-12-28' }), konteks)).status).toBe(200);
    repo.tarikKabar.mockResolvedValue({ status: 'DRAF' });
    expect((await terbit.DELETE(json({}), konteks)).status).toBe(200);
    expect(revalidatePath).toHaveBeenCalledTimes(2);
  });
  it('penolakan dari penyimpanan diteruskan, galat lain tidak membocorkan rinciannya', async () => {
    repo.hapusKabar.mockRejectedValueOnce(new GalatSitus(409, 'Tarik dulu.')).mockRejectedValueOnce(new Error('rahasia tabel'));
    const pertama = await satu.DELETE(json({}), konteks);
    expect([pertama.status, (await pertama.json()).error]).toEqual([409, 'Tarik dulu.']);
    const senyap = vi.spyOn(console, 'error').mockImplementation(() => {});
    const kedua = await satu.DELETE(json({}), konteks);
    expect([kedua.status, (await kedua.json()).error]).toEqual([500, 'Gagal menghapus kabar']);
    senyap.mockRestore();
  });
});

describe('API gambar', () => {
  const kirim = (berkas?: File, untuk?: string) => {
    const f = new FormData();
    if (berkas) f.set('berkas', berkas);
    if (untuk) f.set('untuk', untuk);
    return gambar.POST({ formData: async () => f } as never);
  };
  const foto = async (lebar: number, tinggi: number) => new File([new Uint8Array(await sharp({ create: { width: lebar, height: tinggi, channels: 3, background: '#a86' } })
    .withExif({ IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '6/1 38/1 0/1' } }).jpeg().toBuffer())], 'a.jpg', { type: 'image/jpeg' });

  it('disimpan dalam tiga lebar WebP tanpa keterangan lokasi, tidak diperbesar', async () => {
    const berkas = await foto(1000, 500);
    expect((await sharp(Buffer.from(await berkas.arrayBuffer())).metadata()).exif).toBeDefined();
    const res = await kirim(berkas), { data } = await res.json();
    expect(res.status).toBe(201);
    expect(data).toEqual({ path: expect.stringMatching(/^gambar\/[0-9a-f-]{36}$/), rasio: 2 });
    const [, path, isi] = repo.simpanGambar.mock.calls[0];
    expect(path).toBe(data.path);
    const meta = await Promise.all(isi.map((g: { webp: Buffer }) => sharp(g.webp).metadata()));
    expect(meta.map((m: Metadata) => [m.format, m.width, m.exif])).toEqual(LEBAR_GAMBAR.map(l => ['webp', Math.min(l, 1000), undefined]));
  });
  it('tanpa berkas, terlalu besar, atau bukan foto → 400', async () => {
    expect((await kirim()).status).toBe(400);
    expect((await kirim(new File([new Uint8Array(4 * 1024 * 1024 + 1)], 'a.jpg'))).status).toBe(400);
    expect((await kirim(new File(['<html>'], 'a.jpg', { type: 'image/jpeg' }))).status).toBe(400);
    expect(repo.simpanGambar).not.toHaveBeenCalled();
  });
  it('gambar QRIS hanya dari Superadmin, dan masuk folder rekening', async () => {
    const berkas = await foto(100, 100);
    expect((await kirim(berkas, 'rekening')).status).toBe(403);
    requireRoom.mockResolvedValue({ user: { id: 'u1', roles: ['SUPERADMIN'] }, supabase: 'sb' });
    expect((await (await kirim(berkas, 'rekening')).json()).data.path).toMatch(/^rekening\//);
  });
});
