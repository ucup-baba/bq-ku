'use client';
import { twMerge } from 'tailwind-merge';
import { Receipt, Package, PaperPlaneTilt } from '@phosphor-icons/react';
import { DeretAngka, KartuAngka } from '@/components/ui/KartuAngka';
import { AngkaNaik } from '@/components/ui/AngkaNaik';
import { kelasKartu } from '@/components/ui/Kartu';
import { labelJenis } from '@/lib/donatur/riwayat';
import type { PorsiAkad } from '@/lib/donatur/beranda';
import type { Ringkasan } from '@/lib/donatur/ringkasan';

const WARNA_AKAD: Record<string, string> = {
  ZIS: 'bg-emerald-500', WAKAF: 'bg-teal-500', LAINNYA: 'bg-violet-500',
  ZAKAT: 'bg-emerald-600', INFAQ: 'bg-[#0B5FA5]', SHADAQAH: 'bg-amber-500',
};

export function KartuAkad({ akad, className }: { akad: PorsiAkad[]; className?: string }) {
  return (
    <div className={kelasKartu('biasa', twMerge('h-full space-y-1.5 p-3 md:space-y-2 md:p-4', className))}>
      <p className="text-xs font-bold text-bq-tinta">Komposisi akad</p>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {akad.map(a => <span key={a.jenis} className={WARNA_AKAD[a.jenis] ?? 'bg-slate-400'} style={{ width: `${Math.max(a.persen, 2)}%` }} />)}
      </div>
      {akad.length === 0
        ? <p className="text-xs text-bq-redup">Belum ada data.</p>
        : (
          <ul className="space-y-0.5">
            {akad.slice(0, 3).map((a, i) => (
              <li key={a.jenis} className={`${i >= 2 ? 'hidden md:flex' : 'flex'} items-center justify-between gap-2 text-xs`}>
                <span className="flex min-w-0 items-center gap-1.5 truncate text-bq-redup">
                  <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${WARNA_AKAD[a.jenis] ?? 'bg-slate-400'}`} />
                  {labelJenis(a.jenis)}
                </span>
                <span className="font-bold tabular-nums text-bq-tinta">{a.persen}%</span>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

export function AngkaDonasi({ ringkasan, totalSurat, akad, memuat, className }: {
  ringkasan: Ringkasan | null; totalSurat: number; akad: PorsiAkad[]; memuat: boolean; className?: string;
}) {
  const angka = (v: number | undefined) => (memuat || v === undefined ? '…' : <AngkaNaik nilai={v} />);
  return (
    <DeretAngka label="Ringkasan angka donasi" className={className}>
      <KartuAngka ikon={Receipt} warna="biru" nilai={angka(ringkasan?.jumlahDonasi)} label="Donasi uang" />
      <KartuAngka ikon={Package} warna="jingga" nilai={angka(ringkasan?.jumlahBarang)} label="Donasi barang" />
      <KartuAngka ikon={PaperPlaneTilt} warna="hijau" doodle="bintang" href="/donatur/surat?status=SUDAH" label="Surat terkirim"
        nilai={memuat || !ringkasan ? '…' : <>{angka(ringkasan.suratTerkirim)}<span className="text-base font-bold text-bq-redup">/{totalSurat}</span></>} />
      <KartuAkad akad={akad} />
    </DeretAngka>
  );
}
