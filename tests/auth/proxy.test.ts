import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const getClaims = vi.fn();
const maybeSingle = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({
    auth: { getClaims },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  }),
}));

import { proxy } from '@/proxy';

beforeEach(() => {
  getClaims.mockReset();
  maybeSingle.mockReset();
});

function req(path: string) {
  return new NextRequest(new URL(path, 'http://localhost'));
}

function loggedIn(roles: string[], aktif = true) {
  getClaims.mockResolvedValue({ data: { claims: { sub: 'u1', email: 'a@b.c' } }, error: null });
  maybeSingle.mockResolvedValue({ data: { roles, aktif } });
}

describe('proxy: penjaga bagian', () => {
  it('ADMIN_SANTRI membuka /donatur → redirect ke /', async () => {
    loggedIn(['ADMIN_SANTRI']);
    const res = await proxy(req('/donatur'));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });

  it('ADMIN_SANTRI memanggil /api/donatur/surat → 403 FORBIDDEN', async () => {
    loggedIn(['ADMIN_SANTRI']);
    const res = await proxy(req('/api/donatur/surat'));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe('FORBIDDEN');
  });

  it('ADMIN_DONATUR membuka /santri → redirect ke / (beranda)', async () => {
    loggedIn(['ADMIN_DONATUR']);
    const res = await proxy(req('/santri'));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });

  it.each(['ADMIN_DONATUR', 'PENGURUS', 'PUSTAKAWAN'])('%s membuka / dan /akun → diteruskan, tanpa putaran redirect', async (peran) => {
    loggedIn([peran]);
    for (const p of ['/', '/akun']) {
      const res = await proxy(req(p));
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    }
  });

  it('ADMIN_DONATUR tidak bisa membuka data pendaftaran calon santri', async () => {
    loggedIn(['ADMIN_DONATUR']);
    expect((await proxy(req('/pendaftaran'))).status).toBe(307);
    expect((await proxy(req('/api/pendaftaran/abc'))).status).toBe(403);
  });

  it('ADMIN_DONATUR memanggil /api/notifikasi (path netral) → diteruskan, bukan 403', async () => {
    loggedIn(['ADMIN_DONATUR']);
    const res = await proxy(req('/api/notifikasi'));
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('PENGURUS membuka /santri → redirect ke /', async () => {
    loggedIn(['PENGURUS']);
    const res = await proxy(req('/santri'));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });

  it('PENGURUS memanggil /api/donatur → 403', async () => {
    loggedIn(['PENGURUS']);
    expect((await proxy(req('/api/donatur'))).status).toBe(403);
  });

  it('PENGURUS membuka /lembaga → diteruskan', async () => {
    loggedIn(['PENGURUS']);
    const res = await proxy(req('/lembaga'));
    expect(res.headers.get('location')).toBeNull();
  });

  it('ADMIN_SANTRI membuka /lembaga → redirect ke /', async () => {
    loggedIn(['ADMIN_SANTRI']);
    const res = await proxy(req('/lembaga'));
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });

  it('tanpa peran membuka /lembaga → redirect ke /', async () => {
    loggedIn([], false);
    const res = await proxy(req('/lembaga'));
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });

  it('SUPERADMIN membuka /donatur → diteruskan', async () => {
    loggedIn(['SUPERADMIN']);
    const res = await proxy(req('/donatur'));
    expect(res.headers.get('location')).toBeNull();
  });

  it('pengguna tanpa peran membuka /donatur → redirect ke /, lalu / diteruskan tanpa loop', async () => {
    loggedIn(['ADMIN_SANTRI'], false); // profil nonaktif → roles efektif kosong
    const resDonatur = await proxy(req('/donatur'));
    expect(resDonatur.status).toBe(307);
    expect(new URL(resDonatur.headers.get('location')!).pathname).toBe('/');

    const resHome = await proxy(req('/'));
    expect(resHome.headers.get('location')).toBeNull();
  });
});

describe('proxy: host perpus', () => {
  beforeEach(() => { vi.stubEnv('PERPUS_HOST', 'perpus.localhost'); });
  afterEach(() => { vi.unstubAllEnvs(); });

  const reqHost = (path: string, host: string, accept?: string) => new NextRequest(new URL(path, `http://${host}`), {
    headers: { host, ...(accept ? { 'accept-language': accept } : {}) },
  });

  it('/ → redirect sesuai Accept-Language, tanpa memeriksa sesi', async () => {
    const res = await proxy(reqHost('/', 'perpus.localhost', 'en-US,en'));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get('location')!).pathname).toBe('/en');
    expect(getClaims).not.toHaveBeenCalled();
  });
  it('redirect mempertahankan host publik, bukan host internal server', async () => {
    const r = new NextRequest(new URL('/katalog?q=a', 'http://localhost:3000'), { headers: { host: 'perpus.localhost:3000' } });
    const tujuan = new URL((await proxy(r)).headers.get('location')!);
    expect(tujuan.host).toBe('perpus.localhost:3000');
    expect(tujuan.pathname + tujuan.search).toBe('/id/katalog?q=a');
  });
  it('/id/katalog?q=a di-rewrite dengan query utuh', async () => {
    const res = await proxy(reqHost('/id/katalog?q=a', 'perpus.localhost'));
    const tujuan = new URL(res.headers.get('x-middleware-rewrite')!);
    expect(tujuan.pathname).toBe('/perpusbq/id/katalog');
    expect(tujuan.search).toBe('?q=a');
  });
  it('API bq-ku → 404 di host perpus', async () => {
    const res = await proxy(reqHost('/api/santri', 'perpus.localhost'));
    expect(res.status).toBe(404);
  });
  const sesi = (anggota: boolean) => {
    getClaims.mockResolvedValue({ data: { claims: { sub: 'u1', email: 'a@b.c' } }, error: null });
    maybeSingle.mockResolvedValue({ data: anggota ? { status: 'aktif' } : null });
  };

  it('halaman publik tidak memeriksa sesi', async () => {
    await proxy(reqHost('/id/katalog', 'perpus.localhost'));
    expect(getClaims).not.toHaveBeenCalled();
  });
  it('/pinjamanku tanpa sesi → /id/masuk di host perpus', async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    const tujuan = new URL((await proxy(reqHost('/id/pinjamanku', 'perpus.localhost'))).headers.get('location')!);
    expect(tujuan.host).toBe('perpus.localhost');
    expect(tujuan.pathname).toBe('/id/masuk');
    expect(tujuan.searchParams.get('next')).toBe('/id/pinjamanku');
  });
  it('/pinjamanku sesi tanpa anggota → /id/daftar', async () => {
    sesi(false);
    const tujuan = new URL((await proxy(reqHost('/id/pinjamanku', 'perpus.localhost'))).headers.get('location')!);
    expect(tujuan.pathname).toBe('/id/daftar');
  });
  it('/pinjamanku anggota → rewrite ke folder fisik', async () => {
    sesi(true);
    const res = await proxy(reqHost('/id/pinjamanku', 'perpus.localhost'));
    expect(new URL(res.headers.get('x-middleware-rewrite')!).pathname).toBe('/perpusbq/id/pinjamanku');
  });
  it('/akun tanpa sesi → /en/masuk, anggota → rewrite', async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    expect(new URL((await proxy(reqHost('/en/akun', 'perpus.localhost'))).headers.get('location')!).pathname).toBe('/en/masuk');
    sesi(true);
    expect(new URL((await proxy(reqHost('/en/akun', 'perpus.localhost'))).headers.get('x-middleware-rewrite')!).pathname).toBe('/perpusbq/en/akun');
  });
  it('/masuk milik anggota mengikuti next', async () => {
    sesi(true);
    const tujuan = new URL((await proxy(reqHost('/id/masuk?next=%2Fid%2Fbuku%2Fabcd1234', 'perpus.localhost'))).headers.get('location')!);
    expect(tujuan.pathname).toBe('/id/buku/abcd1234');
    expect(tujuan.search).toBe('');
  });
  it('API anggota dilewatkan di host perpus, 404 di host bq-ku', async () => {
    expect((await proxy(reqHost('/api/perpus-publik/status', 'perpus.localhost'))).status).toBe(200);
    expect((await proxy(reqHost('/api/perpus-publik/status', 'bq-ku.vercel.app'))).status).toBe(404);
  });
  it('/perpusbq di host bq-ku → 404', async () => {
    const res = await proxy(reqHost('/perpusbq/id', 'bq-ku.vercel.app'));
    expect(res.status).toBe(404);
  });
  it('host bq-ku tetap memakai penjaga bagian', async () => {
    getClaims.mockResolvedValue({ data: { claims: null }, error: null });
    const res = await proxy(reqHost('/donatur', 'bq-ku.vercel.app'));
    expect(new URL(res.headers.get('location')!).pathname).toBe('/login');
  });
});

describe('proxy: host situs', () => {
  beforeEach(() => {
    vi.stubEnv('SITUS_HOST', 'situs.localhost');
    vi.stubEnv('PERPUS_HOST', 'perpus.localhost');
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  const reqHost = (path: string, host: string) => new NextRequest(new URL(path, `http://${host}`), { headers: { host } });
  const tulisUlang = async (path: string) => new URL((await proxy(reqHost(path, 'situs.localhost'))).headers.get('x-middleware-rewrite')!);

  it('halaman ditulis ulang ke folder situs tanpa memeriksa sesi', async () => {
    expect((await tulisUlang('/')).pathname).toBe('/situsbq');
    const kabar = await tulisUlang('/kabar?kategori=CERITA');
    expect(kabar.pathname + kabar.search).toBe('/situsbq/kabar?kategori=CERITA');
    expect(getClaims).not.toHaveBeenCalled();
  });
  it('halaman dasbor tidak terbuka di host situs', async () => {
    expect((await tulisUlang('/santri')).pathname).toBe('/situsbq/santri');
  });
  it('API dasbor → 404, API publik situs dilewatkan', async () => {
    for (const p of ['/api/santri', '/api/situs/kabar', '/auth/callback', '/situsbq']) {
      expect((await proxy(reqHost(p, 'situs.localhost'))).status).toBe(404);
    }
    const res = await proxy(reqHost('/api/situs-publik/donasi', 'situs.localhost'));
    expect(res.status).toBe(200);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });
  it('folder dan API situs → 404 di host dasbor', async () => {
    for (const p of ['/situsbq', '/situsbq/kabar', '/api/situs-publik/donasi']) {
      expect((await proxy(reqHost(p, 'bq-ku.vercel.app'))).status).toBe(404);
    }
  });
  it('host perpus tetap milik perpus', async () => {
    const res = await proxy(reqHost('/id/katalog', 'perpus.localhost'));
    expect(new URL(res.headers.get('x-middleware-rewrite')!).pathname).toBe('/perpusbq/id/katalog');
  });
});
