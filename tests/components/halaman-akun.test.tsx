import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next/link', () => ({
  default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a>,
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ user: { nama: 'Ucup', email: 'u@x' }, roles: ['SUPERADMIN'], rooms: ['santri', 'donatur', 'lembaga'], canManageUsers: true, logout: async () => {} }),
}));
vi.mock('@/components/theme/ThemeProvider', () => ({ useTheme: () => ({ theme: 'light', toggleTheme: () => {} }) }));
const n = vi.hoisted(() => ({ daftar: [] as object[] }));
vi.mock('@/components/notifikasi/NotifikasiProvider', () => ({ useNotifikasi: () => ({ daftar: n.daftar, total: n.daftar.length, muatUlang: () => {} }) }));

import { HalamanAkun } from '@/components/akun/HalamanAkun';

describe('HalamanAkun', () => {
  it('satu halaman untuk semua bagian: tidak ada lagi baris pindah ruangan', () => {
    const h = renderToStaticMarkup(<HalamanAkun />);
    expect(h).not.toContain('Pindah ke');
    expect(h).toContain('Semua beres');
    expect(h).toContain('Keluar dari akun');
  });
  it('notifikasi menyebut nama bagiannya', () => {
    n.daftar = [{ id: 'surat-belum-terkirim', ruang: 'donatur', jumlah: 2, judul: '2 surat belum dikirim', sub: 'Kirim lewat WhatsApp', href: '/donatur/surat?status=BELUM' }];
    const h = renderToStaticMarkup(<HalamanAkun />);
    expect(h).toContain('Donatur: ');
    expect(h).toContain('href="/donatur/surat?status=BELUM"');
  });
});
