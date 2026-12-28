// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const isi = vi.hoisted(() => ({ ambilIsi: vi.fn(), simpanBagian: vi.fn(), simpanRekening: vi.fn() }));
const galeri = vi.hoisted(() => ({ daftarGaleri: vi.fn(), tambahFoto: vi.fn(), ubahFoto: vi.fn(), hapusFoto: vi.fn(), urutkanGaleri: vi.fn() }));
const requireRoom = vi.hoisted(() => vi.fn());
const revalidatePath = vi.hoisted(() => vi.fn());
const byteAwal = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db/situs-isi-repo', () => isi);
vi.mock('@/lib/db/situs-galeri-repo', () => galeri);
vi.mock('@/lib/publik/penjaga', () => ({ byteAwal }));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('@/lib/auth/session', () => ({
  requireRoom: (...a: unknown[]) => requireRoom(...a),
  authErrorResponse: (e: unknown) => (e instanceof Error && e.message === 'FORBIDDEN' ? Response.json({}, { status: 403 }) : null),
}));

import * as rIsi from '@/app/api/situs/isi/route';
import * as rRek from '@/app/api/situs/rekening/route';
import * as rFilm from '@/app/api/situs/film/route';
import * as rGal from '@/app/api/situs/galeri/route';
import * as rSatu from '@/app/api/situs/galeri/[id]/route';
import * as rUrut from '@/app/api/situs/galeri/urutan/route';
import { MAKS_FILM } from '@/lib/situs/film';

const json = (b: unknown) => ({ json: async () => b }) as never, konteks = { params: Promise.resolve({ id: 'f1' }) };
const UUID = '0f8fad5b-d9cb-469f-a165-70867728950e', foto = { path: `gambar/${UUID}`, alt: '', x: 50, y: 50, rasio: 1.5 };
const buang = vi.fn(async () => ({})), tiket = vi.fn(async () => ({ data: { signedUrl: 'http://s/x' }, error: null }));
const sb = { storage: { from: () => ({ createSignedUploadUrl: tiket, remove: buang }) } };
const sebagai = (...roles: string[]) => requireRoom.mockResolvedValue({ user: { id: 'u1', roles }, supabase: sb });

beforeEach(() => { vi.clearAllMocks(); requireRoom.mockReset(); sebagai('HUMAS'); });

it('semua pintu meminta bagian Website', async () => {
  requireRoom.mockRejectedValue(new Error('FORBIDDEN'));
  const r = await Promise.all([rIsi.GET(), rIsi.PATCH(json({})), rRek.PUT(json({})), rFilm.POST(json({})), rFilm.PUT(json({})), rGal.GET(), rGal.POST(json({})),
    rSatu.PATCH(json({}), konteks), rSatu.DELETE(json({}), konteks), rUrut.PUT(json({}))]);
  expect(r.map(x => x.status)).toEqual(Array(10).fill(403));
  expect(requireRoom.mock.calls.every(a => a[0] === 'situs')).toBe(true);
});

describe('isi dan rekening', () => {
  it('menyimpan satu bagian lalu menyegarkan situs', async () => {
    const nilai = { besar: 'Halo.', isi: '', sumber: '' };
    expect((await rIsi.PATCH(json({ bagian: 'pesan', nilai: { ...nilai, asing: 1 } }))).status).toBe(200);
    expect(isi.simpanBagian).toHaveBeenCalledWith(sb, 'pesan', nilai);
    expect(revalidatePath).toHaveBeenCalledWith('/situsbq', 'layout');
  });
  it('bagian asing (termasuk rekening) dan isian salah ditolak dengan alamat isiannya', async () => {
    expect((await rIsi.PATCH(json({ bagian: 'situs_rekening', nilai: {} }))).status).toBe(400);
    const r = await rIsi.PATCH(json({ bagian: 'sekilas', nilai: { foto: null, lingkaran: [{ judul: '', isi: 'a' }] } }));
    expect(Object.keys((await r.json()).fields)).toEqual(['lingkaran.0.judul']);
    expect(isi.simpanBagian).not.toHaveBeenCalled();
  });
  it('rekening: Humas ditolak, Superadmin boleh', async () => {
    const r = { rekening: [{ bank: 'Bank Uji', nomor: '1234567890', nama: 'Yayasan Uji' }], qris: null };
    expect((await rRek.PUT(json(r))).status).toBe(403);
    expect(isi.simpanRekening).not.toHaveBeenCalled();
    sebagai('SUPERADMIN');
    expect((await rRek.PUT(json(r))).status).toBe(200);
    expect(isi.simpanRekening).toHaveBeenCalledWith(sb, r, 'u1');
  });
});

describe('film', () => {
  it('tiket: alamat dibuat server, kebesaran ditolak', async () => {
    const d = (await (await rFilm.POST(json({ ukuran: 1000, path: 'rekening/x' }))).json()).data;
    expect(d.path).toMatch(/^film\/[0-9a-f-]{36}\.mp4$/);
    expect((await rFilm.POST(json({ ukuran: MAKS_FILM + 1 }))).status).toBe(400);
  });
  it('bukan MP4 → ditolak dan dibuang; alamat di luar folder film tidak disentuh', async () => {
    const path = `film/${UUID}.mp4`, ftyp = [0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70];
    byteAwal.mockResolvedValueOnce(new Uint8Array(ftyp)).mockResolvedValueOnce(new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e, 0, 0]));
    expect((await rFilm.PUT(json({ ukuran: 10, path }))).status).toBe(200);
    expect(buang).not.toHaveBeenCalled();
    expect((await rFilm.PUT(json({ ukuran: 10, path }))).status).toBe(400);
    expect(buang).toHaveBeenCalledWith([path]);
    expect((await rFilm.PUT(json({ ukuran: 10, path: 'film/../rekening/x.mp4' }))).status).toBe(400);
    expect(buang).toHaveBeenCalledTimes(1);
  });
});

describe('galeri', () => {
  it('foto baru tidak bisa langsung tampil', async () => {
    galeri.tambahFoto.mockResolvedValue({ id: 'f1' });
    expect((await rGal.POST(json({ foto, tampil: true, izin: true }))).status).toBe(201);
    expect(galeri.tambahFoto).toHaveBeenCalledWith(sb, foto, 'u1');
    expect((await rGal.POST(json({ foto: { ...foto, path: `rekening/${UUID}` } }))).status).toBe(400);
  });
  it('menampilkan foto wajib menjawab soal izin; menyembunyikan tidak', async () => {
    expect((await rSatu.PATCH(json({ tampil: true }), konteks)).status).toBe(400);
    expect((await rSatu.PATCH(json({ tampil: true, izin: false }), konteks)).status).toBe(400);
    expect((await rSatu.PATCH(json({}), konteks)).status).toBe(400);
    expect(galeri.ubahFoto).not.toHaveBeenCalled();
    expect((await rSatu.PATCH(json({ tampil: true, izin: true }), konteks)).status).toBe(200);
    expect((await rSatu.PATCH(json({ tampil: false }), konteks)).status).toBe(200);
    expect(revalidatePath).toHaveBeenCalledTimes(2);
  });
  it('urutan hanya menerima id yang benar', async () => {
    expect((await rUrut.PUT(json({ id: ['x'] }))).status).toBe(400);
    expect((await rUrut.PUT(json({ id: [UUID] }))).status).toBe(200);
  });
});
