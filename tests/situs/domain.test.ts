import { describe, it, expect } from 'vitest';
import { alamatSitus, hostSitus, ruteHostSitus, situsPercobaan } from '@/lib/situs/domain';

describe('hostSitus', () => {
  it('cocok dengan daftar dipisah koma, abaikan port & huruf besar', () => {
    expect(hostSitus('situs.localhost:3000', 'www.contoh.org, situs.localhost')).toBe(true);
    expect(hostSitus('WWW.Contoh.org', 'www.contoh.org')).toBe(true);
  });
  it('host lain, host kosong, atau env kosong → false', () => {
    expect(hostSitus('bq-ku.vercel.app', 'www.contoh.org')).toBe(false);
    expect(hostSitus(null, 'www.contoh.org')).toBe(false);
    expect(hostSitus('www.contoh.org', '')).toBe(false);
    expect(hostSitus('www.contoh.org', undefined)).toBe(false);
  });
});

describe('alamatSitus', () => {
  it('memakai host pertama', () => {
    expect(alamatSitus('www.contoh.org, contoh.org')).toBe('https://www.contoh.org');
    expect(alamatSitus('situs.localhost')).toBe('http://situs.localhost:3000');
  });
  it('null bila situs belum dipasang', () => {
    expect(alamatSitus('')).toBeNull();
    expect(alamatSitus(undefined)).toBeNull();
  });
});

describe('situsPercobaan', () => {
  it('hanya alamat percobaan Vercel yang disembunyikan dari mesin pencari', () => {
    expect(situsPercobaan('contoh.vercel.app')).toBe(true);
    expect(situsPercobaan('www.contoh.org, contoh.vercel.app')).toBe(false);
    expect(situsPercobaan('vercel.app.contoh.org')).toBe(false);
    expect(situsPercobaan('')).toBe(false);
  });
});

describe('ruteHostSitus', () => {
  it('halaman ditulis ulang ke folder fisik', () => {
    expect(ruteHostSitus('/')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq' });
    expect(ruteHostSitus('/kabar')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/kabar' });
    expect(ruteHostSitus('/kabar/arung-jeram')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/kabar/arung-jeram' });
  });
  it('alamat lama tanpa awalan tetap masuk ke situs', () => {
    expect(ruteHostSitus('/tulisan-lama-wordpress')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/tulisan-lama-wordpress' });
  });
  it('API, auth, dan folder internal ditolak', () => {
    for (const p of ['/api', '/api/santri', '/api/situs', '/api/situs/kabar', '/api/perpus-publik', '/auth', '/auth/callback', '/situsbq', '/situsbq/kabar', '/perpusbq/id']) {
      expect(ruteHostSitus(p)).toEqual({ jenis: 'tolak' });
    }
  });
  it('hanya API publik situs yang dilewatkan, awalan mirip tetap ditolak', () => {
    expect(ruteHostSitus('/api/situs-publik')).toEqual({ jenis: 'lewat' });
    expect(ruteHostSitus('/api/situs-publik/donasi')).toEqual({ jenis: 'lewat' });
    expect(ruteHostSitus('/api/situs-publikasi')).toEqual({ jenis: 'tolak' });
  });
  it('manifest, robots, dan sitemap memakai milik situs', () => {
    expect(ruteHostSitus('/manifest.webmanifest')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/manifest' });
    expect(ruteHostSitus('/robots.txt')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/robots' });
    expect(ruteHostSitus('/sitemap.xml')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/sitemap.xml' });
  });
  it('halaman dasbor tidak terbuka: berakhir di folder situs, bukan di dasbor', () => {
    expect(ruteHostSitus('/santri')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/santri' });
    expect(ruteHostSitus('/login')).toEqual({ jenis: 'tulis-ulang', ke: '/situsbq/login' });
  });
  it('aset internal Next dilewatkan', () => {
    expect(ruteHostSitus('/_next/webpack-hmr')).toEqual({ jenis: 'lewat' });
  });
});
