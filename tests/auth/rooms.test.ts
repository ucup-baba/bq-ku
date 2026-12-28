import { describe, it, expect } from 'vitest';
import { pathNetral, roomsFor, roomOfPath, ROOM_HOME } from '@/lib/auth/rooms';

describe('bagian aplikasi', () => {
  it('memetakan peran ke bagian', () => {
    expect(roomsFor(['ADMIN_SANTRI'])).toEqual(['santri']);
    expect(roomsFor(['ADMIN_DONATUR'])).toEqual(['donatur']);
    expect(roomsFor(['SUPERADMIN'])).toEqual(['santri', 'donatur', 'lembaga', 'perpus', 'situs']);
    expect(roomsFor(['PENGURUS'])).toEqual(['lembaga']);
    expect(roomsFor(['PENGURUS', 'ADMIN_SANTRI'])).toEqual(['santri', 'lembaga']);
    expect(roomsFor(['VIEWER'])).toEqual(['santri']);
    expect(roomsFor(['PUSTAKAWAN'])).toEqual(['perpus']);
    expect(roomsFor(['HUMAS'])).toEqual(['situs']);
    expect(roomsFor(['HUMAS', 'ADMIN_SANTRI'])).toEqual(['santri', 'situs']);
    expect(roomsFor([])).toEqual([]);
  });
  it('menentukan bagian dari path', () => {
    expect(roomOfPath('/donatur/surat/baru')).toBe('donatur');
    expect(roomOfPath('/api/donatur/surat')).toBe('donatur');
    expect(roomOfPath('/lembaga/santri/abc')).toBe('lembaga');
    expect(roomOfPath('/api/lembaga/ringkasan')).toBe('lembaga');
    expect(roomOfPath('/perpus/buku')).toBe('perpus');
    expect(roomOfPath('/api/perpus/buku')).toBe('perpus');
    expect(roomOfPath('/situs')).toBe('situs');
    expect(roomOfPath('/situs/pratinjau')).toBe('situs');
    expect(roomOfPath('/api/situs/kabar/abc')).toBe('situs');
    for (const p of ['/santri', '/pendaftaran', '/pendaftaran/abc', '/api/pendaftaran/abc', '/lembagaku', '/perpusbq', '/situsbq', '/api/situs-publik/donasi']) expect(roomOfPath(p)).toBe('santri');
  });
  it('beranda, akun & notifikasi milik semua peran', () => {
    for (const p of ['/', '/akun', '/api/notifikasi']) expect(pathNetral(p)).toBe(true);
    for (const p of ['/santri', '/akun/lain', '/donatur', '/api/pengguna']) expect(pathNetral(p)).toBe(false);
  });
  it('halaman utama tiap bagian', () => {
    expect(ROOM_HOME).toEqual({ santri: '/santri', donatur: '/donatur', lembaga: '/lembaga', perpus: '/perpus', situs: '/situs' });
  });
});
