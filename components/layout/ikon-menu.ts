import { House, HandHeart, Scroll, Users, UserPlus, ShieldCheck, Plus, FolderSimple, Wallet, Books, ListChecks, BookBookmark, UserList, PenNib, ChatCircleText, QrCode, ChartBar, Robot, Newspaper, HandCoins, Images, Browser, type Icon } from '@phosphor-icons/react';
import type { KunciIkon } from '@/lib/nav/menu';

export const IKON_MENU: Record<KunciIkon, Icon> = {
  beranda: House,
  ringkasan: ChartBar,
  donatur: HandHeart,
  surat: Scroll,
  direktori: Users,
  pendaftaran: UserPlus,
  pengguna: ShieldCheck,
  ai: Robot,
  tambah: Plus,
  folder: FolderSimple,
  keuangan: Wallet,
  buku: Books,
  audit: ListChecks,
  pinjaman: BookBookmark,
  anggota: UserList,
  penulis: PenNib,
  catatan: ChatCircleText,
  cek: QrCode,
  kabar: Newspaper,
  masuk: HandCoins,
  galeri: Images,
  isi: Browser,
};
