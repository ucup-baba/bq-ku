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
/** Seluruh slot (ikon + nama) menjadi sasaran sentuh; nama sejajar di dasar bar untuk semua slot. */
const kelasSlot = 'tekan group flex h-full w-full flex-col items-center justify-end gap-1 rounded-2xl pb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A3E635]';
const kelasBulat = 'absolute left-1/2 top-0 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bq-tombol text-white shadow-[0_10px_20px_-8px_rgb(10_127_67/0.8)]';

function NamaSlot({ children, aktif = false }: { children: string; aktif?: boolean }) {
  return <span className={`max-w-full truncate px-0.5 text-xs leading-4 ${aktif ? 'font-bold text-[#BEF264]' : 'font-medium text-white/80 group-hover:text-white'}`}>{children}</span>;
}

/**
 * Bar bawah HP & tablet bergaya takik: item aktif naik ke lingkaran limau dengan takik yang
 * bergeser mulus, dan setiap slot bernama; tombol tengah untuk tindakan utama; Menu membuka semua bagian.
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
    const ini = i === aktif;
    // Ikon slot aktif digantikan gelembung limau di atasnya.
    const kelasIkon = `text-white/80 transition-opacity duration-200 group-hover:text-white ${ini ? 'opacity-0' : ''}`;
    if (s.jenis === 'menu') {
      return (
        <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu}
          aria-label={total > 0 ? `Menu, ${total} notifikasi` : 'Menu'} className={kelasSlot}>
          <SquaresFour size={24} aria-hidden="true" className={kelasIkon} />
          <NamaSlot aktif={ini}>Menu</NamaSlot>
        </button>
      );
    }
    if (s.jenis === 'aksi') {
      const satu = s.aksi.length === 1 ? s.aksi[0] : null;
      const isi = <><span className={kelasBulat}><Plus size={28} weight="bold" aria-hidden="true" /></span><NamaSlot>Tambah</NamaSlot></>;
      return satu
        ? <Link href={satu.href} aria-label={satu.label} title={satu.label} className={kelasSlot}>{isi}</Link>
        : <button type="button" onClick={() => setTambah(true)} aria-haspopup="dialog" aria-expanded={tambah} aria-label="Tambah data" className={kelasSlot}>{isi}</button>;
    }
    const Ikon = IKON_MENU[s.item.ikon];
    const diSini = itemAktif(pathname, s.item.href);
    return (
      <Link href={s.item.href} aria-label={s.item.label} title={s.item.label} aria-current={diSini ? 'page' : undefined}
        className={kelasSlot}>
        {s.utama
          ? <span className={kelasBulat}><Ikon size={28} weight="bold" aria-hidden="true" /></span>
          : <Ikon size={24} aria-hidden="true" className={kelasIkon} />}
        <NamaSlot aktif={ini || (s.utama && diSini)}>{s.item.pendek ?? s.item.label}</NamaSlot>
      </Link>
    );
  };

  return (
    <>
      {/* Isi halaman memudar di belakang bar supaya tidak mengintip lewat takiknya. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 bg-gradient-to-t from-bq-bg from-60% to-transparent lg:hidden print:hidden" />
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
              <li key={i} className="relative flex h-full min-w-0 items-center justify-center">
                {render(s, i)}
                {s.jenis === 'menu' && total > 0 && (
                  <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 ml-1.5 transition-[top] duration-200 ${i === aktif ? '-top-7' : 'top-1.5'}`}>
                    <Lencana jumlah={total} className="h-[18px] min-w-[18px] px-1 ring-2 ring-[#152A26] dark:ring-[#0B1513]" />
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
