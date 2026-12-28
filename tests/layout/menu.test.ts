import { describe, it, expect } from 'vitest';
import { aksiCepat, itemAktif, jumlahTugas, kelompokDari, ruangTunggal, samakanPath, sembunyikanNavHp, slotHp, susunMenu, type SlotHp } from '@/lib/nav/menu';
import type { UserRole } from '@/lib/auth/roles';
import { susunNotifikasi } from '@/lib/notifikasi/jenis';

const kelompok = (...r: UserRole[]) => susunMenu(r).map(k => k.id);
const href = (id: string, ...r: UserRole[]) => susunMenu(r).find(k => k.id === id)?.item.map(i => i.href);
const hrefSlot = (s: SlotHp[]) => s.flatMap(x => (x.jenis === 'tautan' ? [x.item.href] : []));

describe('susunMenu', () => {
  it('superadmin melihat semua bagian dalam satu menu', () => {
    expect(kelompok('SUPERADMIN')).toEqual(['utama', 'santri', 'donatur', 'perpus', 'lembaga', 'situs', 'pengaturan']);
  });
  it('tiap peran hanya melihat bagiannya', () => {
    expect(kelompok('ADMIN_SANTRI')).toEqual(['utama', 'santri']);
    expect(kelompok('ADMIN_DONATUR')).toEqual(['utama', 'donatur']);
    expect(kelompok('PUSTAKAWAN')).toEqual(['utama', 'perpus']);
    expect(kelompok('PENGURUS')).toEqual(['utama', 'lembaga']);
    expect(kelompok('HUMAS')).toEqual(['utama', 'situs']);
    expect(kelompok()).toEqual(['utama']);
  });
  it('Humas: kabar, galeri, dan isi halaman', () => {
    expect(href('situs', 'HUMAS')).toEqual(['/situs/kabar', '/situs/galeri', '/situs/isi']);
    expect(hrefSlot(slotHp(['HUMAS']))).toEqual(['/', '/situs/kabar', '/situs/galeri']);
  });
  it('viewer hanya membaca data santri: tanpa Pendaftaran dan Surat', () => {
    expect(href('santri', 'VIEWER')).toEqual(['/santri']);
    expect(href('santri', 'ADMIN_SANTRI')).toEqual(['/santri', '/pendaftaran', '/surat']);
  });
  it('Lembaga tidak mengulang halaman yang sudah punya versi kerjanya', () => {
    expect(href('lembaga', 'SUPERADMIN')).toEqual(['/lembaga', '/lembaga/berkas', '/lembaga/keuangan']);
    expect(href('lembaga', 'PENGURUS')).toEqual(['/lembaga/santri', '/lembaga/donatur', '/lembaga/surat', '/lembaga/berkas', '/lembaga/keuangan']);
    expect(href('lembaga', 'PENGURUS', 'ADMIN_SANTRI')).toEqual(['/lembaga', '/lembaga/donatur', '/lembaga/surat', '/lembaga/berkas', '/lembaga/keuangan']);
  });
  it('"Ringkasan" hanya ada bila Beranda berisi gabungan beberapa bagian', () => {
    expect(href('donatur', 'ADMIN_DONATUR')).toEqual(['/donatur/daftar', '/donatur/surat', '/donatur/masuk']);
    expect(href('donatur', 'ADMIN_DONATUR', 'ADMIN_SANTRI')![0]).toBe('/donatur');
    expect(ruangTunggal(['ADMIN_DONATUR'])).toBe('donatur');
    expect(ruangTunggal(['SUPERADMIN'])).toBeNull();
  });
  it('moderasi catatan perpus hanya untuk superadmin', () => {
    expect(href('perpus', 'PUSTAKAWAN')).not.toContain('/perpus/catatan');
    expect(href('perpus', 'SUPERADMIN')).toContain('/perpus/catatan');
  });
  it('tidak ada tujuan ganda di seluruh menu', () => {
    const semua = susunMenu(['SUPERADMIN']).flatMap(k => k.item.map(i => i.href));
    expect(new Set(semua).size).toBe(semua.length);
  });
});

describe('slotHp', () => {
  const peran: UserRole[][] = [['SUPERADMIN'], ['ADMIN_SANTRI'], ['ADMIN_DONATUR'], ['PUSTAKAWAN'], ['PENGURUS'], ['ADMIN_SANTRI', 'PUSTAKAWAN'], ['PENGURUS', 'ADMIN_SANTRI'], ['PENGURUS', 'SUPERADMIN']];
  it.each(peran.map(r => [r.join('+'), r] as const))('%s: 5 slot, Beranda di kiri, tombol tengah, Menu di kanan, tanpa tujuan ganda', (_n, r) => {
    const s = slotHp(r);
    expect(s).toHaveLength(5);
    expect(s[0]).toMatchObject({ jenis: 'tautan', item: { href: '/' } });
    expect(s[2].jenis === 'aksi' || (s[2].jenis === 'tautan' && s[2].utama)).toBe(true);
    expect(s[4]).toEqual({ jenis: 'menu' });
    const h = hrefSlot(s);
    expect(new Set(h).size).toBe(h.length);
  });
  it('satu bagian: dua halaman utamanya mengapit tombol tengah', () => {
    expect(hrefSlot(slotHp(['ADMIN_SANTRI']))).toEqual(['/', '/santri', '/pendaftaran']);
    expect(hrefSlot(slotHp(['ADMIN_DONATUR']))).toEqual(['/', '/donatur/daftar', '/donatur/surat']);
    expect(hrefSlot(slotHp(['PUSTAKAWAN']))).toEqual(['/', '/perpus/pinjaman', '/perpus/buku', '/perpus/anggota']);
    expect(hrefSlot(slotHp(['PENGURUS']))).toEqual(['/', '/lembaga/santri', '/lembaga/berkas', '/lembaga/donatur']);
  });
  it('beberapa bagian: halaman pertama dari dua bagian teratas', () => {
    expect(hrefSlot(slotHp(['SUPERADMIN']))).toEqual(['/', '/santri', '/donatur/daftar']);
  });
  it('viewer: Beranda, Data santri, Menu saja', () => {
    expect(slotHp(['VIEWER']).map(s => s.jenis)).toEqual(['tautan', 'tautan', 'menu']);
  });
});

describe('aksiCepat', () => {
  it('mengikuti hak membuat data', () => {
    expect(aksiCepat(['SUPERADMIN']).map(a => a.href)).toEqual(['/tambah', '/donatur/surat/baru', '/situs/kabar/baru']);
    expect(aksiCepat(['HUMAS']).map(a => a.href)).toEqual(['/situs/kabar/baru']);
    expect(aksiCepat(['VIEWER'])).toEqual([]);
    expect(aksiCepat(['PENGURUS'])).toEqual([]);
  });
});

describe('itemAktif & kelompokDari', () => {
  it('ringkasan hanya aktif pada path persis, lainnya per segmen', () => {
    expect(itemAktif('/donatur/daftar', '/donatur')).toBe(false);
    expect(itemAktif('/santri', '/')).toBe(false);
    expect(itemAktif('/donatur/daftar/abc', '/donatur/daftar')).toBe(true);
    expect(itemAktif('/santrikhusus', '/santri')).toBe(false);
  });
  it('Surat donatur tidak aktif di halaman buat surat, tetapi aktif di detail surat', () => {
    expect(itemAktif('/donatur/surat/baru', '/donatur/surat')).toBe(false);
    expect(itemAktif('/donatur/surat/123', '/donatur/surat')).toBe(true);
  });
  it('Kabar tidak aktif di halaman tulis kabar baru, tetapi aktif saat mengubahnya', () => {
    expect(itemAktif('/situs/kabar/baru', '/situs/kabar')).toBe(false);
    expect(itemAktif('/situs/kabar/123', '/situs/kabar')).toBe(true);
    expect(itemAktif('/situs/kabar', '/situs')).toBe(false);
  });
  it('kelompok halaman', () => {
    expect(kelompokDari('/')).toBe('utama');
    expect(kelompokDari('/pendaftaran/abc')).toBe('santri');
    expect(kelompokDari('/perpus/buku')).toBe('perpus');
    expect(kelompokDari('/situs/kabar/baru')).toBe('situs');
    expect(kelompokDari('/pengguna')).toBe('pengaturan');
  });
});

describe('samakanPath & jumlahTugas', () => {
  const daftar = susunNotifikasi({ perpusPengajuan: 2, perpusKlaim: 1, suratBelumTerkirim: 4 });
  it('pustakawan: ringkasan perpus = Beranda, tugasnya menempel di Beranda', () => {
    expect(samakanPath('/perpus', ['PUSTAKAWAN'])).toBe('/');
    expect(jumlahTugas('/', daftar, ['PUSTAKAWAN'])).toBe(3);
  });
  it('superadmin: tugas menempel di menu halamannya, query diabaikan', () => {
    expect(samakanPath('/perpus', ['SUPERADMIN'])).toBe('/perpus');
    expect(jumlahTugas('/perpus', daftar, ['SUPERADMIN'])).toBe(3);
    expect(jumlahTugas('/donatur/surat', daftar, ['SUPERADMIN'])).toBe(4);
    expect(jumlahTugas('/', daftar, ['SUPERADMIN'])).toBe(0);
  });
  it('data santri tidak pernah dianggap Beranda', () => {
    expect(samakanPath('/santri', ['ADMIN_SANTRI'])).toBe('/santri');
  });
});

describe('sembunyikanNavHp', () => {
  it('hanya di layar satu tugas', () => {
    for (const p of ['/donatur/surat/baru', '/tambah', '/santri/abc/edit', '/donatur/surat/abc/edit', '/situs/kabar/baru', '/situs/kabar/abc', '/situs/isi/pembuka']) expect(sembunyikanNavHp(p)).toBe(true);
    for (const p of ['/', '/donatur/surat', '/santri/abc', '/pendaftaran', '/situs', '/situs/kabar', '/situs/isi', '/situs/galeri']) expect(sembunyikanNavHp(p)).toBe(false);
  });
});
