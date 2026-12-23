'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus, SquaresFour } from '@phosphor-icons/react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useNotifikasi } from '@/components/notifikasi/NotifikasiProvider';
import { slotHp, itemAktif, samakanPath, sembunyikanNavHp, type SlotHp } from '@/lib/nav/menu';
import { IKON_MENU } from './ikon-menu';
import { Lencana } from './Lencana';
import { LembarMenu, LembarTambah } from './LembarMenu';

/** Titik tengah slot ke-i dari n slot, dalam persen lebar bar. */
export function posisiSlot(i: number, n: number): number {
  return ((i + 0.5) / n) * 100;
}

/** Slot yang ditandai aktif: jalan pintas yang cocok, atau Menu untuk halaman lain. Tombol tengah tidak bertakik (-1). */
export function slotAktif(slot: SlotHp[], pathname: string): number {
  const cocok = slot.findIndex(s => s.jenis === 'tautan' && itemAktif(pathname, s.item.href));
  if (cocok < 0) return slot.findIndex(s => s.jenis === 'menu');
  const s = slot[cocok];
  return s.jenis === 'tautan' && s.utama ? -1 : cocok;
}

const adalahTengah = (s: SlotHp) => s.jenis === 'aksi' || (s.jenis === 'tautan' && s.utama);
const kelasIkon = 'tekan flex h-12 w-12 items-center justify-center rounded-full text-white/70 transition-[color,opacity] duration-200 hover:text-white';
const kelasTengah = 'tekan absolute left-1/2 top-0 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0E9F54] text-white shadow-[0_10px_20px_-8px_rgb(14_159_84/0.8)]';

/**
 * Bar bawah HP & tablet bergaya takik: item aktif naik ke lingkaran limau dengan takik yang
 * bergeser mulus; tombol tengah untuk tindakan utama; Menu membuka semua bagian.
 */
export function BottomNav() {
  const { roles } = useAuth();
  const { total } = useNotifikasi();
  const mentah = usePathname();
  const [menu, setMenu] = useState(false);
  const [tambah, setTambah] = useState(false);
  if (sembunyikanNavHp(mentah)) return null;

  const pathname = samakanPath(mentah, roles);
  const slot = slotHp(roles);
  const n = slot.length;
  const aktif = slotAktif(slot, pathname);
  const iTengah = slot.findIndex(adalahTengah);
  const sekarang = aktif >= 0 ? slot[aktif] : null;
  const IkonAktif = sekarang?.jenis === 'tautan' ? IKON_MENU[sekarang.item.ikon] : SquaresFour;
  const aksi = slot.find(s => s.jenis === 'aksi')?.aksi ?? [];

  const gaya = {
    '--takik-x': `${posisiSlot(aktif >= 0 ? aktif : 0, n)}%`,
    '--takik-r': aktif >= 0 ? '31px' : '0px',
    '--fab-x': `${posisiSlot(Math.max(iTengah, 0), n)}%`,
    ...(iTengah < 0 ? { '--fab-r': '0px' } : {}),
  } as React.CSSProperties;

  const render = (s: SlotHp, i: number) => {
    const redup = i === aktif ? 'opacity-0' : '';
    if (s.jenis === 'menu') {
      return (
        <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu}
          aria-label={total > 0 ? `Menu, ${total} notifikasi` : 'Menu'} className={`${kelasIkon} relative ${redup}`}>
          <SquaresFour size={24} aria-hidden="true" />
        </button>
      );
    }
    if (s.jenis === 'aksi') {
      const satu = s.aksi.length === 1 ? s.aksi[0] : null;
      const isi = <Plus size={28} weight="bold" aria-hidden="true" />;
      return satu
        ? <Link href={satu.href} aria-label={satu.label} title={satu.label} className={kelasTengah}>{isi}</Link>
        : <button type="button" onClick={() => setTambah(true)} aria-haspopup="dialog" aria-expanded={tambah} aria-label="Tambah data" className={kelasTengah}>{isi}</button>;
    }
    const Ikon = IKON_MENU[s.item.ikon];
    const diSini = itemAktif(pathname, s.item.href);
    return (
      <Link href={s.item.href} aria-label={s.item.label} title={s.item.label} aria-current={diSini ? 'page' : undefined}
        className={s.utama ? kelasTengah : `${kelasIkon} ${redup}`}>
        <Ikon size={s.utama ? 28 : 24} weight={s.utama ? 'bold' : 'regular'} aria-hidden="true" />
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="Navigasi bawah" style={gaya}
        className="nav-takik fixed inset-x-3 bottom-3 z-40 mx-auto max-w-lg pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        <div className="relative h-16">
          <div aria-hidden="true" className="bar-takik absolute inset-0 rounded-[26px] bg-[#152A26] shadow-angkat dark:bg-[#0B1513] dark:ring-1 dark:ring-white/10" />
          <span aria-hidden="true"
            className={`gelembung-takik absolute top-0 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#A3E635] text-[#152A26] shadow-[0_8px_18px_-6px_rgb(163_230_53/0.8)] ${aktif >= 0 ? 'opacity-100' : 'scale-50 opacity-0'}`}>
            <IkonAktif size={24} weight="fill" />
          </span>
          <ul className="relative grid h-full items-center" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {slot.map((s, i) => (
              <li key={i} className="relative flex h-full items-center justify-center">
                {render(s, i)}
                {s.jenis === 'menu' && total > 0 && (
                  <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 ml-1.5 transition-[top] duration-200 ${i === aktif ? '-top-7' : 'top-2'}`}>
                    <Lencana jumlah={total} className="h-4 min-w-4 px-1 text-[10px] ring-2 ring-[#152A26] dark:ring-[#0B1513]" />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <LembarMenu buka={menu} onTutup={() => setMenu(false)} />
      <LembarTambah buka={tambah} onTutup={() => setTambah(false)} aksi={aksi} />
    </>
  );
}
