import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const s = vi.hoisted(() => ({ path: '/', roles: ['ADMIN_DONATUR'] as string[], total: 0 }));
vi.mock('next/navigation', () => ({ usePathname: () => s.path, useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a>,
}));
vi.mock('@/components/auth/AuthProvider', () => ({ useAuth: () => ({ user: { nama: 'Ucup' }, roles: s.roles }) }));
vi.mock('@/components/notifikasi/NotifikasiProvider', () => ({ useNotifikasi: () => ({ daftar: [], total: s.total, muatUlang: () => {} }) }));

import { BottomNav } from '@/components/layout/BottomNav';
const html = () => renderToStaticMarkup(<BottomNav />);

describe('BottomNav', () => {
  beforeEach(() => { s.path = '/'; s.roles = ['ADMIN_DONATUR']; s.total = 0; });

  it('5 slot bernama: Beranda aktif, satu aksi langsung ke halamannya, takik di Beranda', () => {
    const h = html();
    expect(h.match(/<li/g)).toHaveLength(5);
    expect(h).toMatch(/href="\/" aria-label="Beranda"[^>]*aria-current="page"/);
    expect(h).toContain('href="/donatur/surat/baru" aria-label="Surat donatur"');
    expect(h).toContain('aria-label="Menu"');
    expect(h).toContain('--takik-x:10%');
    expect(h).toContain('--fab-x:50%');
    for (const nama of ['Beranda', 'Donatur', 'Tambah', 'Surat', 'Menu']) expect(h).toContain(`>${nama}</span>`);
  });
  it('lebih dari satu aksi: tombol tengah membuka pilihan', () => {
    s.roles = ['SUPERADMIN'];
    const h = html();
    expect(h).toContain('aria-label="Tambah data"');
    expect(h).not.toContain('href="/tambah"');
  });
  it('halaman di luar jalan pintas: Menu yang ditandai', () => {
    s.path = '/akun';
    expect(html()).toContain('--takik-x:90%');
  });
  it('halaman tombol tengah: tanpa takik kedua, tombolnya yang bertanda', () => {
    s.roles = ['PENGURUS']; s.path = '/lembaga/berkas';
    const h = html();
    expect(h).toContain('--takik-r:0px');
    expect(h).toMatch(/href="\/lembaga\/berkas"[^>]*aria-current="page"/);
  });
  it('viewer tanpa tombol tengah: lubang tombol ditutup', () => {
    s.roles = ['VIEWER'];
    const h = html();
    expect(h.match(/<li/g)).toHaveLength(3);
    expect(h).toContain('--fab-r:0px');
  });
  it('jumlah notifikasi menempel di Menu', () => {
    s.total = 12;
    const h = html();
    expect(h).toContain('aria-label="Menu, 12 notifikasi"');
    expect(h).toContain('9+');
  });
  it('disembunyikan di halaman Buat Surat', () => {
    s.path = '/donatur/surat/baru';
    expect(html()).toBe('');
  });
});
