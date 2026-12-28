import { BookOpen, HandCoins, Buildings, Books, GearSix, Globe, House, type Icon } from '@phosphor-icons/react';
import type { WarnaUbin } from '@/components/ui/IkonUbin';
import type { IdKelompok } from '@/lib/nav/menu';

/** Ikon & warna tetap tiap bagian: sama di sidebar, menu HP, dan kartu beranda. */
export const RUANG_TAMPILAN: Record<IdKelompok, { ikon: Icon; warna: WarnaUbin }> = {
  utama: { ikon: House, warna: 'hijau' },
  santri: { ikon: BookOpen, warna: 'hijau' },
  donatur: { ikon: HandCoins, warna: 'biru' },
  lembaga: { ikon: Buildings, warna: 'ungu' },
  perpus: { ikon: Books, warna: 'jingga' },
  situs: { ikon: Globe, warna: 'merah' },
  pengaturan: { ikon: GearSix, warna: 'abu' },
};
