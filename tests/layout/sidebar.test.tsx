import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { bacaLipat, ciutDariCookie, cookieSidebar, kelompokTerbuka, simpanLipat } from '@/lib/ui/sidebar';

const s = vi.hoisted(() => ({ path: '/donatur/surat', roles: ['SUPERADMIN'] as string[] }));
vi.mock('next/navigation', () => ({ usePathname: () => s.path }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a>,
}));
vi.mock('@/components/auth/AuthProvider', () => ({ useAuth: () => ({ user: { nama: 'Ucup' }, roles: s.roles }) }));
vi.mock('@/components/notifikasi/NotifikasiProvider', () => ({
  useNotifikasi: () => ({ daftar: [{ id: 'calon-baru', ruang: 'santri', jumlah: 3, judul: '', sub: '', href: '/pendaftaran' }], total: 3, muatUlang: () => {} }),
}));
import { Sidebar } from '@/components/layout/Sidebar';

describe('Sidebar', () => {
  beforeEach(() => { s.path = '/donatur/surat'; s.roles = ['SUPERADMIN']; });

  it('semua bagian dalam satu daftar, halaman aktif ditandai, tanpa tombol pindah ruangan', () => {
    const h = renderToStaticMarkup(<Sidebar />);
    for (const t of ['Santri', 'Donatur', 'Perpustakaan', 'Lembaga', 'Pengaturan']) expect(h).toContain(`>${t}</span>`);
    expect(h).toMatch(/href="\/donatur\/surat"[^>]*aria-current="page"/);
    expect(h).not.toContain('Pindah ke');
    expect(h).toContain('3 perlu ditindaklanjuti');
  });
  it('kelompok panjang dilipat kecuali halamannya sedang dibuka', () => {
    expect(renderToStaticMarkup(<Sidebar />)).toMatch(/aria-expanded="false" aria-controls="menu-perpus"/);
    s.path = '/perpus/buku';
    expect(renderToStaticMarkup(<Sidebar />)).toMatch(/aria-expanded="true" aria-controls="menu-perpus"/);
  });
  it('ciut: nama bagian tetap terbaca pembaca layar', () => {
    const h = renderToStaticMarkup(<Sidebar ciutAwal />);
    expect(h).toContain('aria-label="Perpustakaan"');
    expect(h).toContain('aria-label="Lebarkan menu"');
  });
});

describe('preferensi sidebar', () => {
  it('cookie ciut bolak-balik', () => {
    expect(cookieSidebar(true)).toContain('bq_sidebar=ciut');
    expect(ciutDariCookie('ciut')).toBe(true);
    expect(ciutDariCookie('lebar')).toBe(false);
    expect(ciutDariCookie(undefined)).toBe(false);
  });
  it('status lipat tahan terhadap storage rusak atau diblokir', () => {
    expect(bacaLipat({ getItem: () => '{rusak' })).toEqual({});
    expect(bacaLipat({ getItem: () => '[1]' })).toEqual({});
    expect(bacaLipat({ getItem: () => { throw new Error('blokir'); } })).toEqual({});
    expect(() => simpanLipat({ setItem: () => { throw new Error('blokir'); } }, { a: true })).not.toThrow();
  });
  it('pilihan pengguna mengalahkan aturan bawaan', () => {
    const panjang = { id: 'perpus', item: Array(9).fill(0) };
    expect(kelompokTerbuka(panjang, 'utama', false, {})).toBe(false);
    expect(kelompokTerbuka(panjang, 'utama', true, {})).toBe(true);
    expect(kelompokTerbuka(panjang, 'perpus', false, { perpus: false })).toBe(false);
  });
});
