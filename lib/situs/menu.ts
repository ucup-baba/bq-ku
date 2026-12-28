import type { TautanMenu } from '@/components/situs-publik/NavSitus';
import type { Situs } from './data';

const perpus = (s: Situs): TautanMenu[] => (s.perpus ? [{ nama: 'Perpus BQ', ke: s.perpus }] : []);

/** Menu selayar penuh. */
export const menuUtama = (s: Situs): TautanMenu[] => [
  { nama: 'Cerita santri', ke: '/#cerita' },
  { nama: 'Kabar', ke: '/kabar' },
  ...perpus(s),
  { nama: 'Tentang kami', ke: '/tentang' },
  { nama: 'Donasi', ke: '/donasi' },
  { nama: s.daftar.teks, ke: s.daftar.ke },
];

export const menuKaki = (s: Situs): TautanMenu[] => {
  const k = s.isi.kontak;
  return [
    { nama: 'Kabar', ke: '/kabar' }, { nama: 'Kajian', ke: '/kajian' }, { nama: 'Galeri', ke: '/galeri' }, { nama: 'Tentang kami', ke: '/tentang' },
    ...perpus(s),
    { nama: 'YouTube', ke: k.youtube }, { nama: 'Instagram', ke: k.instagram }, { nama: 'Facebook', ke: k.facebook }, { nama: 'TikTok', ke: k.tiktok },
  ].filter(m => m.ke);
};
