import { canEditSantri, canManageDonatur, canManageSitus, canManageUsers, type UserRole } from '@/lib/auth/roles';
import { roomOfPath, roomsFor, ROOM_HOME, ROOM_LABEL, type Room } from '@/lib/auth/rooms';
import type { Notifikasi } from '@/lib/notifikasi/jenis';

export type KunciIkon = 'beranda' | 'ringkasan' | 'donatur' | 'surat' | 'direktori' | 'pendaftaran' | 'pengguna' | 'ai' | 'tambah'
  | 'folder' | 'keuangan' | 'buku' | 'audit' | 'pinjaman' | 'anggota' | 'penulis' | 'catatan' | 'cek' | 'kabar' | 'masuk' | 'galeri' | 'isi';
export type ItemMenu = {
  href: string; label: string; ikon: KunciIkon;
  /** Nama pendek di bar bawah HP (maks. ±9 huruf). */
  pendek?: string;
  /** Halaman penanda fitur yang belum jadi. */
  segera?: boolean;
};
export type IdKelompok = 'utama' | Room | 'pengaturan';
export type KelompokMenu = { id: IdKelompok; label: string; item: ItemMenu[] };
export type AksiCepat = { href: string; label: string; sub: string; ikon: KunciIkon; ruang: Room };

export const BERANDA: ItemMenu = { href: '/', label: 'Beranda', ikon: 'beranda' };
const DIREKTORI: ItemMenu = { href: '/santri', label: 'Data santri', pendek: 'Santri', ikon: 'direktori' };
const PENDAFTARAN: ItemMenu = { href: '/pendaftaran', label: 'Pendaftaran', pendek: 'Calon', ikon: 'pendaftaran' };
const SURAT_SANTRI: ItemMenu = { href: '/surat', label: 'Surat santri', ikon: 'surat', segera: true };

const RINGKASAN_DONATUR: ItemMenu = { href: '/donatur', label: 'Ringkasan donasi', ikon: 'ringkasan' };
const DAFTAR_DONATUR: ItemMenu = { href: '/donatur/daftar', label: 'Daftar donatur', pendek: 'Donatur', ikon: 'donatur' };
const SURAT_DONATUR: ItemMenu = { href: '/donatur/surat', label: 'Surat donatur', pendek: 'Surat', ikon: 'surat' };
const DONASI_MASUK: ItemMenu = { href: '/donatur/masuk', label: 'Donasi dari website', ikon: 'masuk' };

const RINGKASAN_PERPUS: ItemMenu = { href: '/perpus', label: 'Ringkasan perpus', ikon: 'ringkasan' };
const PINJAMAN: ItemMenu = { href: '/perpus/pinjaman', label: 'Pinjaman', ikon: 'pinjaman' };
const BUKU: ItemMenu = { href: '/perpus/buku', label: 'Buku', ikon: 'buku' };
const ANGGOTA: ItemMenu = { href: '/perpus/anggota', label: 'Anggota', ikon: 'anggota' };
const PENULIS: ItemMenu = { href: '/perpus/penulis', label: 'Penulis', ikon: 'penulis' };
const DONASI_PERPUS: ItemMenu = { href: '/perpus/donasi', label: 'Donasi & pengadaan', ikon: 'keuangan' };
const AUDIT: ItemMenu = { href: '/perpus/audit', label: 'Audit kode', ikon: 'audit' };
const CEK: ItemMenu = { href: '/perpus/cek', label: 'Cek bulanan', ikon: 'cek' };
const CATATAN: ItemMenu = { href: '/perpus/catatan', label: 'Catatan pembaca', ikon: 'catatan' };

const RINGKASAN_LEMBAGA: ItemMenu = { href: '/lembaga', label: 'Ringkasan yayasan', ikon: 'ringkasan' };
const SANTRI_LEMBAGA: ItemMenu = { href: '/lembaga/santri', label: 'Santri', ikon: 'direktori' };
const DONATUR_LEMBAGA: ItemMenu = { href: '/lembaga/donatur', label: 'Donatur', ikon: 'donatur' };
const SURAT_LEMBAGA: ItemMenu = { href: '/lembaga/surat', label: 'Surat', ikon: 'surat' };
const BERKAS_LEMBAGA: ItemMenu = { href: '/lembaga/berkas', label: 'Berkas lembaga', pendek: 'Berkas', ikon: 'folder' };
const KEUANGAN: ItemMenu = { href: '/lembaga/keuangan', label: 'Keuangan', ikon: 'keuangan', segera: true };

const RINGKASAN_SITUS: ItemMenu = { href: '/situs', label: 'Ringkasan website', ikon: 'ringkasan' };
const KABAR: ItemMenu = { href: '/situs/kabar', label: 'Kabar', ikon: 'kabar' };
const GALERI: ItemMenu = { href: '/situs/galeri', label: 'Galeri', ikon: 'galeri' };
const ISI_SITUS: ItemMenu = { href: '/situs/isi', label: 'Isi halaman', ikon: 'isi' };

const PENGGUNA: ItemMenu = { href: '/pengguna', label: 'Pengguna & peran', ikon: 'pengguna' };
const AI: ItemMenu = { href: '/ai', label: 'AI & OCR', ikon: 'ai' };

/** Pengguna dengan tepat satu bagian: Beranda sudah berisi ringkasan bagian itu. */
export const ruangTunggal = (roles: UserRole[]): Room | null => {
  const rooms = roomsFor(roles);
  return rooms.length === 1 ? rooms[0] : null;
};

/**
 * Pengguna satu bagian membuka ringkasan bagiannya lewat Beranda, jadi alamat ringkasannya
 * (mis. /perpus dari notifikasi) dianggap Beranda. Direktori santri punya menunya sendiri.
 */
export function samakanPath(path: string, roles: UserRole[]): string {
  const r = ruangTunggal(roles);
  return r && r !== 'santri' && path === ROOM_HOME[r] ? '/' : path;
}

/**
 * Seluruh menu aplikasi untuk sekumpulan peran. Kelompok tanpa hak tidak ada. Salinan baca-saja di
 * Lembaga (santri, donatur, surat) hanya muncul bila pengguna tidak punya halaman kerjanya.
 */
export function susunMenu(roles: UserRole[]): KelompokMenu[] {
  const rooms = roomsFor(roles);
  const banyak = rooms.length > 1;
  const punya = (r: Room) => rooms.includes(r);
  const jika = (syarat: boolean, ...item: ItemMenu[]) => (syarat ? item : []);
  const editor = canEditSantri(roles);

  const isi: Record<Room, ItemMenu[]> = {
    santri: [DIREKTORI, ...jika(editor, PENDAFTARAN, SURAT_SANTRI)],
    donatur: [...jika(banyak, RINGKASAN_DONATUR), DAFTAR_DONATUR, SURAT_DONATUR, DONASI_MASUK],
    perpus: [...jika(banyak, RINGKASAN_PERPUS), PINJAMAN, BUKU, ANGGOTA, PENULIS, DONASI_PERPUS, AUDIT, CEK, ...jika(canManageUsers(roles), CATATAN)],
    lembaga: [...jika(banyak, RINGKASAN_LEMBAGA), ...jika(!punya('santri'), SANTRI_LEMBAGA),
      ...jika(!punya('donatur'), DONATUR_LEMBAGA, SURAT_LEMBAGA), BERKAS_LEMBAGA, KEUANGAN],
    situs: [...jika(banyak, RINGKASAN_SITUS), KABAR, GALERI, ISI_SITUS],
  };
  const urutan: Room[] = ['santri', 'donatur', 'perpus', 'lembaga', 'situs'];
  return [
    { id: 'utama', label: 'Utama', item: [BERANDA] },
    ...urutan.filter(punya).map(r => ({ id: r, label: ROOM_LABEL[r], item: isi[r] })),
    ...(canManageUsers(roles) ? [{ id: 'pengaturan' as const, label: 'Pengaturan', item: [PENGGUNA, AI] }] : []),
  ];
}

/** Tindakan membuat data baru yang boleh dilakukan peran ini. */
export function aksiCepat(roles: UserRole[]): AksiCepat[] {
  const out: AksiCepat[] = [];
  if (canEditSantri(roles)) out.push({ href: '/tambah', label: 'Santri baru', sub: 'Isi data dan pindai berkas', ikon: 'direktori', ruang: 'santri' });
  if (canManageDonatur(roles)) out.push({ href: '/donatur/surat/baru', label: 'Surat donatur', sub: 'Catat donasi dan buat ucapan terima kasih', ikon: 'surat', ruang: 'donatur' });
  if (canManageSitus(roles)) out.push({ href: '/situs/kabar/baru', label: 'Kabar baru', sub: 'Tulis cerita atau kegiatan untuk website', ikon: 'kabar', ruang: 'situs' });
  return out;
}

export type SlotHp =
  | { jenis: 'tautan'; item: ItemMenu; utama: boolean }
  /** Tombol + yang membuka pilihan bila tindakannya lebih dari satu. */
  | { jenis: 'aksi'; aksi: AksiCepat[] }
  | { jenis: 'menu' };

/**
 * Bar bawah HP: Beranda, dua jalan pintas mengapit tombol tengah, lalu Menu (membuka semua bagian).
 * Satu bagian → dua halaman utamanya; beberapa bagian → halaman pertama dari dua bagian teratas.
 */
export function slotHp(roles: UserRole[]): SlotHp[] {
  const rooms = roomsFor(roles);
  const editor = canEditSantri(roles);
  const pintas: Record<Room, ItemMenu[]> = {
    santri: [DIREKTORI, ...(editor ? [PENDAFTARAN] : [])],
    donatur: [DAFTAR_DONATUR, SURAT_DONATUR],
    perpus: [PINJAMAN, ANGGOTA],
    lembaga: [...(rooms.includes('santri') ? [] : [SANTRI_LEMBAGA]), ...(rooms.includes('donatur') ? [] : [DONATUR_LEMBAGA])],
    situs: [KABAR, GALERI],
  };
  const urutan = (['santri', 'donatur', 'perpus', 'lembaga', 'situs'] as Room[]).filter(r => rooms.includes(r) && pintas[r].length > 0);
  const [a, b] = urutan.length > 1 ? [pintas[urutan[0]][0], pintas[urutan[1]][0]] : (pintas[urutan[0]] ?? []);

  const aksi = aksiCepat(roles);
  const tengah: SlotHp | null = aksi.length > 0 ? { jenis: 'aksi', aksi }
    : rooms.includes('lembaga') ? { jenis: 'tautan', item: BERKAS_LEMBAGA, utama: true }
      : rooms.includes('perpus') ? { jenis: 'tautan', item: BUKU, utama: true } : null;
  const tautan = (item?: ItemMenu): SlotHp[] => (item ? [{ jenis: 'tautan', item, utama: false }] : []);
  return [...tautan(BERANDA), ...tautan(a), ...(tengah ? [tengah] : []), ...tautan(b), { jenis: 'menu' }];
}

const HANYA_PERSIS = new Set(['/', '/donatur', '/lembaga', '/perpus', '/situs']);

export function itemAktif(pathname: string, href: string): boolean {
  if (HANYA_PERSIS.has(href)) return pathname === href;
  if (href === '/donatur/surat' && (pathname === '/donatur/surat/baru' || pathname.startsWith('/donatur/surat/baru/'))) return false;
  if (href === '/situs/kabar' && pathname === '/situs/kabar/baru') return false;
  return pathname === href || pathname.startsWith(href + '/');
}

/** Kelompok menu tempat sebuah halaman berada (untuk membuka kelompoknya di sidebar). */
export function kelompokDari(pathname: string): IdKelompok {
  if (pathname === '/' || pathname === '/akun') return 'utama';
  if (itemAktif(pathname, '/pengguna') || itemAktif(pathname, '/ai')) return 'pengaturan';
  return roomOfPath(pathname);
}

/** Jumlah tugas yang menempel di sebuah item menu, dari notifikasi yang mengarah ke halamannya. */
export function jumlahTugas(href: string, daftar: Notifikasi[] | null, roles: UserRole[]): number {
  return (daftar ?? []).filter(n => samakanPath(n.href.split('?')[0], roles) === href).reduce((a, n) => a + n.jumlah, 0);
}

/** Layar satu tugas (Buat Surat, wizard santri, tulis kabar) punya tombol aksi menempel di bawah sendiri. */
export function sembunyikanNavHp(pathname: string): boolean {
  return pathname === '/donatur/surat/baru' || pathname === '/tambah'
    || /^\/situs\/(kabar|isi)\/[^/]+$/.test(pathname)
    || /^\/santri\/[^/]+\/edit$/.test(pathname) || /^\/donatur\/surat\/[^/]+\/edit$/.test(pathname);
}
