'use client';
import Link from 'next/link';
import { CaretRight } from '@phosphor-icons/react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useNotifikasi } from '@/components/notifikasi/NotifikasiProvider';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { KELAS_UBIN } from '@/components/ui/IkonUbin';
import { InisialUbin } from '@/components/ui/InisialUbin';
import { getRoleLabel } from '@/lib/auth/roles';
import { itemAktif, jumlahTugas, samakanPath, susunMenu, type AksiCepat } from '@/lib/nav/menu';
import { usePathname } from 'next/navigation';
import { IKON_MENU } from './ikon-menu';
import { RUANG_TAMPILAN } from './ikon-ruang';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { Lencana } from './Lencana';

/** Menu lengkap di HP: akun di atas, lalu semua bagian sebagai ubin ikon. */
export function LembarMenu({ buka, onTutup }: { buka: boolean; onTutup: () => void }) {
  const { user, roles } = useAuth();
  const { daftar, total } = useNotifikasi();
  const path = samakanPath(usePathname(), roles);
  const kelompok = susunMenu(roles).filter(k => k.id !== 'utama');
  return (
    <LembarBawah buka={buka} onTutup={onTutup} judul="Menu">
      <nav aria-label="Semua menu" className="space-y-5 pb-2">
        <Link href="/akun" onClick={onTutup} className="tekan flex items-center gap-3 rounded-2xl border border-bq-garis p-3">
          <InisialUbin nama={user?.nama || 'Pengguna'} indeks={0} className="h-11 w-11 text-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-extrabold text-bq-tinta">{user?.nama}</span>
            <span className="block truncate text-xs text-bq-redup">{roles.map(getRoleLabel).join(', ')}</span>
          </span>
          <Lencana jumlah={total} />
          <CaretRight size={16} weight="bold" className="shrink-0 text-bq-redup" aria-hidden="true" />
        </Link>
        {kelompok.map(k => {
          const w = KELAS_UBIN[RUANG_TAMPILAN[k.id].warna];
          return (
            <section key={k.id} aria-labelledby={`lembar-${k.id}`}>
              <h3 id={`lembar-${k.id}`} className="mb-2.5 text-sm font-extrabold text-bq-tinta">{k.label}</h3>
              <ul className="grid grid-cols-4 gap-x-2 gap-y-3 md:grid-cols-5">
                {k.item.map(i => {
                  const Ikon = IKON_MENU[i.ikon];
                  const aktif = itemAktif(path, i.href);
                  return (
                    <li key={i.href}>
                      <Link href={i.href} onClick={onTutup} aria-current={aktif ? 'page' : undefined}
                        className="tekan flex flex-col items-center gap-1.5 text-center">
                        <span aria-hidden="true" className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${w.ubin} ${aktif ? 'ring-2 ring-bq-hijau ring-offset-2 ring-offset-bq-surface' : ''}`}>
                          <Ikon size={26} weight="duotone" className={w.ikon} />
                          <Lencana jumlah={jumlahTugas(i.href, daftar, roles)} className="absolute -right-1.5 -top-1.5 ring-2 ring-bq-surface" />
                        </span>
                        <span className={`text-xs leading-tight ${aktif ? 'font-bold text-bq-tinta' : 'font-medium text-bq-redup'}`}>
                          {i.label}{i.segera && <span className="block font-normal">Segera</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </nav>
    </LembarBawah>
  );
}

/** Pilihan tombol + bila pengguna boleh membuat lebih dari satu jenis data. */
export function LembarTambah({ buka, onTutup, aksi }: { buka: boolean; onTutup: () => void; aksi: AksiCepat[] }) {
  return (
    <LembarBawah buka={buka} onTutup={onTutup} judul="Tambah data">
      <ul className="space-y-2.5 pb-2">
        {aksi.map(a => (
          <li key={a.href}>
            <Link href={a.href} onClick={onTutup} className="tekan flex items-center gap-3 rounded-2xl border border-bq-garis p-3.5 transition-colors hover:border-bq-biru">
              <IkonUbin ikon={IKON_MENU[a.ikon]} warna={RUANG_TAMPILAN[a.ruang].warna} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-bq-tinta">{a.label}</span>
                <span className="block text-xs text-bq-redup">{a.sub}</span>
              </span>
              <CaretRight size={16} weight="bold" className="shrink-0 text-bq-redup" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </LembarBawah>
  );
}
