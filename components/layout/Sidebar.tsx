'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CaretDown, SidebarSimple } from '@phosphor-icons/react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useNotifikasi } from '@/components/notifikasi/NotifikasiProvider';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { itemAktif, jumlahTugas, kelompokDari, ruangTunggal, samakanPath, susunMenu, type ItemMenu, type KelompokMenu } from '@/lib/nav/menu';
import { bacaLipat, cookieSidebar, kelompokTerbuka, simpanLipat, storageAman, type StatusLipat } from '@/lib/ui/sidebar';
import { RUANG_TAMPILAN } from './ikon-ruang';
import { Lencana } from './Lencana';

const FOKUS = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';
const AKTIF = 'bg-emerald-50 text-bq-tinta dark:bg-emerald-950/50';
const DIAM = 'text-bq-redup hover:bg-slate-100 hover:text-bq-tinta dark:hover:bg-slate-800/60';

type PropsMenu = { path: string; tugas: (href: string) => number };

/** Tautan-tautan satu kelompok, digantung pada garis pandu; halaman aktif menebalkan ruas garisnya. */
function DaftarItem({ item, path, tugas, onPilih }: PropsMenu & { item: ItemMenu[]; onPilih?: () => void }) {
  return (
    <ul className="space-y-0.5 border-l-2 border-bq-garis pl-2">
      {item.map(i => {
        const aktif = itemAktif(path, i.href);
        return (
          <li key={i.href} className="relative">
            {aktif && <span aria-hidden="true" className="absolute -left-[10px] inset-y-1.5 w-0.5 rounded-full bg-bq-hijau" />}
            <Link href={i.href} onClick={onPilih} aria-current={aktif ? 'page' : undefined}
              className={`flex h-9 items-center gap-2 rounded-xl px-3 text-sm transition-colors ${FOKUS} ${aktif ? `${AKTIF} font-bold` : `${DIAM} font-medium`}`}>
              <span className="min-w-0 flex-1 truncate">{i.label}</span>
              {i.segera && <span className="shrink-0 text-xs font-medium text-bq-redup">Segera</span>}
              <Lencana jumlah={tugas(i.href)} lembut />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Kelompok pada sidebar lebar: kepala berikon yang bisa dilipat. */
function KelompokLebar({ k, terbuka, onLipat, ...menu }: PropsMenu & { k: KelompokMenu; terbuka: boolean; onLipat: () => void }) {
  const r = RUANG_TAMPILAN[k.id];
  const jumlah = k.item.reduce((a, i) => a + menu.tugas(i.href), 0);
  return (
    <div>
      <button type="button" onClick={onLipat} aria-expanded={terbuka} aria-controls={`menu-${k.id}`}
        className={`flex h-11 w-full items-center gap-3 rounded-2xl px-1.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/60 ${FOKUS}`}>
        <IkonUbin ikon={r.ikon} warna={r.warna} ukuran="sm" />
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-bq-tinta">{k.label}</span>
        {!terbuka && <Lencana jumlah={jumlah} lembut />}
        <CaretDown size={14} weight="bold" aria-hidden="true" className={`mr-1.5 shrink-0 text-bq-redup transition-transform duration-200 ${terbuka ? '' : '-rotate-90'}`} />
      </button>
      <div id={`menu-${k.id}`} hidden={!terbuka} className="mb-1 ml-[21px] mt-1">
        <DaftarItem item={k.item} {...menu} />
      </div>
    </div>
  );
}

/** Kelompok pada sidebar ciut: ikon saja, isinya muncul di panel samping saat disorot, difokus, atau diketuk. */
function KelompokCiut({ k, urutan, aktif, ...menu }: PropsMenu & { k: KelompokMenu; urutan: number; aktif: boolean }) {
  const [buka, setBuka] = useState(false);
  const wadah = useRef<HTMLDivElement>(null);
  const r = RUANG_TAMPILAN[k.id];
  const jumlah = k.item.reduce((a, i) => a + menu.tugas(i.href), 0);
  // Panel yang akan melewati dasar layar digeser naik (tinggi baris menu tetap, jadi cukup dihitung).
  const atas = 72 + urutan * 52;
  const tinggi = 64 + k.item.length * 38;
  return (
    <div ref={wadah} className="relative" onMouseEnter={() => setBuka(true)} onMouseLeave={() => setBuka(false)}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setBuka(false); }}
      onKeyDown={e => { if (e.key === 'Escape') setBuka(false); }}>
      <button type="button" aria-label={k.label} aria-expanded={buka} aria-haspopup="true" onClick={() => setBuka(true)}
        className={`relative flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${FOKUS} ${aktif ? AKTIF : DIAM}`}>
        <IkonUbin ikon={r.ikon} warna={r.warna} ukuran="sm" />
        <Lencana jumlah={jumlah} className="absolute right-0 top-0 h-[18px] min-w-[18px] px-1 ring-2 ring-bq-surface" />
      </button>
      {buka && (
        <div className="absolute left-full z-10 pl-4" style={{ top: `min(0px, calc(100dvh - ${atas + tinggi + 12}px))` }}>
          <div className="w-60 rounded-2xl border border-bq-garis bg-bq-surface p-3 shadow-angkat">
            <p className="px-1 pb-2 text-sm font-bold text-bq-tinta">{k.label}</p>
            <DaftarItem item={k.item} {...menu} onPilih={() => setBuka(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Sidebar desktop (≥1024px): semua bagian yang boleh dibuka pengguna dalam satu daftar.
 * Bisa diciutkan menjadi 76px; pilihannya disimpan di cookie supaya server merender lebar yang benar.
 */
export function Sidebar({ ciutAwal = false }: { ciutAwal?: boolean }) {
  const { user, roles } = useAuth();
  const { daftar, total } = useNotifikasi();
  const path = samakanPath(usePathname(), roles);
  const [ciut, setCiut] = useState(ciutAwal);
  const [lipat, setLipat] = useState<StatusLipat>({});
  useEffect(() => { setLipat(bacaLipat(storageAman())); }, []);

  const [utama, ...kelompok] = susunMenu(roles);
  const tunggal = ruangTunggal(roles) !== null;
  const aktif = kelompokDari(path);
  const menu: PropsMenu = { path, tugas: href => jumlahTugas(href, daftar, roles) };
  const beranda = utama.item[0];
  const diAkun = path === '/akun';
  // Menu yang sedang dibuka selalu terlihat, juga bila letaknya di bawah batas gulir.
  const gulir = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = gulir.current, a = w?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!w || !a || ciut) return;
    const lewat = a.getBoundingClientRect().bottom - w.getBoundingClientRect().bottom + 16;
    const kurang = a.getBoundingClientRect().top - w.getBoundingClientRect().top - 16;
    if (lewat > 0) w.scrollTop += lewat; else if (kurang < 0) w.scrollTop += kurang;
  }, [path, ciut, lipat]);

  const ubahCiut = () => {
    const baru = !ciut;
    setCiut(baru);
    document.cookie = cookieSidebar(baru);
  };
  const ubahLipat = (id: string, terbuka: boolean) => {
    setLipat(l => { const baru = { ...l, [id]: !terbuka }; simpanLipat(storageAman(), baru); return baru; });
  };

  return (
    <>
      <div aria-hidden="true" className={`hidden shrink-0 transition-[width] duration-200 ease-out lg:block ${ciut ? 'w-[76px]' : 'w-64'}`} />
      <nav aria-label="Navigasi utama" data-ciut={ciut || undefined}
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-bq-garis bg-bq-surface transition-[width] duration-200 ease-out lg:flex ${ciut ? 'w-[76px]' : 'w-64'}`}>
        <Link href="/" aria-label="BQ-ku, ke Beranda" className={`mx-3 mt-3 flex h-12 shrink-0 items-center gap-3 rounded-2xl px-1 ${FOKUS}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
          {!ciut && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-base font-extrabold text-bq-tinta">BQ-ku</span>
              <span className="block truncate text-xs text-bq-redup">Baitul Qowwam</span>
            </span>
          )}
        </Link>

        <div ref={gulir} className={`min-h-0 flex-1 px-3 py-3 ${ciut ? 'flex flex-col gap-1' : 'space-y-1 scrollbar-tipis overflow-y-auto'}`}>
          <Link href="/" aria-label={ciut ? beranda.label : undefined} title={ciut ? beranda.label : undefined}
            aria-current={path === '/' ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-2xl transition-colors ${FOKUS} ${ciut ? 'h-12 w-12 justify-center' : 'h-11 px-1.5'} ${path === '/' ? AKTIF : DIAM}`}>
            <IkonUbin ikon={RUANG_TAMPILAN.utama.ikon} warna="hijau" ukuran="sm" />
            {!ciut && <span className="min-w-0 flex-1 truncate text-sm font-bold text-bq-tinta">{beranda.label}</span>}
            {!ciut && <Lencana jumlah={menu.tugas('/')} lembut />}
          </Link>
          {kelompok.map((k, i) => {
            if (ciut) return <KelompokCiut key={k.id} k={k} urutan={i + 1} aktif={aktif === k.id} {...menu} />;
            const terbuka = kelompokTerbuka(k, aktif, tunggal, lipat);
            return <KelompokLebar key={k.id} k={k} terbuka={terbuka} onLipat={() => ubahLipat(k.id, terbuka)} {...menu} />;
          })}
        </div>

        <div className={`shrink-0 border-t border-bq-garis p-3 ${ciut ? 'space-y-1' : 'flex items-center gap-1'}`}>
          <Link href="/akun" aria-label={total > 0 ? `Akun, ${total} notifikasi` : 'Akun'} aria-current={diAkun ? 'page' : undefined}
            className={`flex min-w-0 items-center gap-3 rounded-2xl transition-colors ${FOKUS} ${ciut ? 'h-12 w-12 justify-center' : 'h-12 flex-1 px-1.5'} ${diAkun ? AKTIF : DIAM}`}>
            <span aria-hidden="true" className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B5FA5] text-sm font-extrabold text-white">
              {user?.nama?.trim().charAt(0).toUpperCase() || 'A'}
              <Lencana jumlah={total} className="absolute -right-1.5 -top-1.5 h-[18px] min-w-[18px] px-1 ring-2 ring-bq-surface" />
            </span>
            {!ciut && (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-bold text-bq-tinta">{user?.nama}</span>
                <span className="block truncate text-xs text-bq-redup">{total > 0 ? `${total} notifikasi` : 'Akun dan pengaturan'}</span>
              </span>
            )}
          </Link>
          <button type="button" onClick={ubahCiut} aria-label={ciut ? 'Lebarkan menu' : 'Ciutkan menu'} title={ciut ? 'Lebarkan menu' : 'Ciutkan menu'}
            className={`tekan flex shrink-0 items-center justify-center rounded-2xl transition-colors ${FOKUS} ${DIAM} ${ciut ? 'h-11 w-12' : 'h-11 w-10'}`}>
            <SidebarSimple size={20} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </>
  );
}
