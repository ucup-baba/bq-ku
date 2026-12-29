// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { ISI_BAWAAN, type IsiSitus } from '@/lib/situs/isi';

const h = vi.hoisted(() => ({ isi: null as unknown, kabar: [] as Record<string, unknown>[] }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/situs/data', () => ({ ambilSitus: async () => ({ isi: h.isi }) }));
vi.mock('@/lib/situs/kabar-publik', () => ({
  ambilDaftarKabar: async () => h.kabar, ambilKabar: async (s: string) => h.kabar.find(k => k.slug === s) ?? null,
}));
import { GET } from '@/app/situsbq/kartu/[...nama]/route';

const minta = (...nama: string[]) => GET(new Request('http://situs.localhost/kartu'), { params: Promise.resolve({ nama }) });
const foto = { path: 'gambar/contoh', alt: 'Contoh', x: 50, y: 50, rasio: 1.5 };
const ambil = vi.fn(), fetchAsli = globalThis.fetch;

beforeEach(async () => {
  h.isi = ISI_BAWAAN;
  h.kabar = [{ id: '1', slug: 'contoh', judul: 'Judul contoh', kategori: 'KEGIATAN', sampul: foto, tautanVideo: null, terbitPada: '2026-07-20T00:00:00Z' }];
  const gambar = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#0a0' } }).webp().toBuffer();
  ambil.mockReset().mockImplementation(async () => new Response(new Uint8Array(gambar)));
  // Mesin gambar memuat dirinya lewat fetch juga; hanya permintaan foto yang ditiru.
  vi.stubGlobal('fetch', (u: string | URL, o?: RequestInit) => (String(u).startsWith('data:') || String(u).startsWith('file:') ? fetchAsli(u, o) : ambil(u, o)));
});
afterEach(() => vi.unstubAllGlobals());

describe('GET /kartu/…', () => {
  it('semua halaman punya kartu JPEG 1200×630, juga saat fotonya belum diisi', async () => {
    for (const nama of ['beranda', 'kabar', 'kajian', 'galeri', 'tentang', 'donasi']) {
      const res = await minta(nama);
      expect(res.headers.get('Content-Type'), nama).toBe('image/jpeg');
      const isi = Buffer.from(await res.arrayBuffer());
      expect(await sharp(isi).metadata(), nama).toMatchObject({ format: 'jpeg', width: 1200, height: 630 });
      expect(isi.length, nama).toBeLessThan(300_000);
    }
  });
  it('kartu kabar memakai foto sampulnya', async () => {
    expect((await minta('kabar', 'contoh')).status).toBe(200);
    expect(String(ambil.mock.calls[0][0])).toContain('gambar/contoh-1920.webp');
  });
  it('kartu donasi memakai foto pilihan pertama yang berfoto', async () => {
    const isi = structuredClone(ISI_BAWAAN) as IsiSitus;
    isi.donasi.pilihan[1].foto = foto; h.isi = isi;
    expect((await minta('donasi')).status).toBe(200);
    expect(ambil).toHaveBeenCalledTimes(1);
  });
  it('foto yang sudah dihapus diganti latar polos; server foto yang bermasalah menjadi galat', async () => {
    ambil.mockImplementation(async () => new Response('', { status: 400 }));
    expect((await minta('kabar', 'contoh')).status).toBe(200);
    ambil.mockImplementation(async () => new Response('', { status: 503 }));
    await expect(minta('kabar', 'contoh')).rejects.toThrow('503');
  });
  it('kabar yang belum tayang dan nama yang tidak dikenal → 404', async () => {
    for (const nama of [['kabar', 'draf'], ['lain'], ['kabar', 'contoh', 'x'], ['donasi', 'x']]) expect((await minta(...nama)).status, nama.join('/')).toBe(404);
  });
});
