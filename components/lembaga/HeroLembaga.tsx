'use client';
import { DownloadSimple } from '@phosphor-icons/react';
import type { PeriodeLembaga, Ringkasan } from '@/lib/lembaga/ringkasan';
import { daftarPerhatian, keteranganDonasi, labelPeriode, rupiahRingkas } from '@/lib/lembaga/tampilan';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { TombolIkon } from '@/components/ui/Tombol';
import { DoodleCoretan } from '@/components/ui/DoodleStickers';
import { DoodleGambar } from '@/components/ui/DoodleGambar';
import { kelasKartu } from '@/components/ui/Kartu';

export const OPSI_PERIODE_LEMBAGA: Array<{ value: PeriodeLembaga; label: string; labelPendek: string }> = [
  { value: 'bulan-ini', label: 'Bulan ini', labelPendek: 'Bulan' },
  { value: '3-bulan', label: '3 bulan', labelPendek: '3 bln' },
  { value: '12-bulan', label: '12 bulan', labelPendek: '12 bln' },
  { value: 'tahun-ini', label: 'Tahun ini', labelPendek: 'Tahun' },
];

/** Kartu utama: tiga angka yayasan yang paling sering ditanyakan saat rapat. */
export function HeroLembaga({ r, periode, onPeriode, onUnduh, className }: {
  r: Ringkasan; periode: PeriodeLembaga; onPeriode: (p: PeriodeLembaga) => void; onUnduh: () => void; className?: string;
}) {
  const perhatian = daftarPerhatian(r).length;
  const keterangan = keteranganDonasi(r);
  return (
    <section aria-labelledby="judul-ringkasan" className={kelasKartu('hero', `relative flex flex-col overflow-hidden p-4 md:p-6 ${className ?? ''}`)}>
      <DoodleGambar className="pointer-events-none absolute -right-1 -top-1 text-white/35">
        <DoodleCoretan className="h-8 w-20" />
      </DoodleGambar>
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <h2 id="judul-ringkasan" className="text-sm font-bold text-white">{labelPeriode(r.periode)}</h2>
        <div className="flex items-center gap-1">
          <ChipPilihan<PeriodeLembaga> gaya="hero" label="Periode" opsi={OPSI_PERIODE_LEMBAGA} nilai={periode} onPilih={onPeriode} />
          <TombolIkon ikon={DownloadSimple} label="Unduh ringkasan (CSV)" ukuran="sm" varian="polos" onClick={onUnduh}
            className="text-white hover:bg-white/15 hover:text-white" />
        </div>
      </div>
      <dl className="relative mt-5 grid grid-cols-2 gap-x-4 gap-y-4 md:mt-7">
        <div className="col-span-2">
          <dt className="text-sm font-semibold text-white/90">Donasi uang</dt>
          <dd className="text-4xl font-black tabular-nums tracking-tight md:text-5xl">{rupiahRingkas(r.donasi.totalUang)}</dd>
          {keterangan && <dd className="mt-0.5 text-xs text-white/90">{keterangan}</dd>}
        </div>
        <div>
          <dt className="text-sm font-semibold text-white/90">Santri aktif</dt>
          <dd className="text-2xl font-black tabular-nums">{r.santri.aktif}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-white/90">Perlu perhatian</dt>
          <dd className="text-2xl font-black tabular-nums">{perhatian > 0 ? `${perhatian} hal` : 'Semua beres'}</dd>
        </div>
      </dl>
    </section>
  );
}
