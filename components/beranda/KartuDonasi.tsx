import { createServerSupabase } from '@/lib/supabase/server';
import { rekap } from '@/lib/db/donatur-repo';
import { bandingkanBulan, rentangTren } from '@/lib/donatur/beranda';
import { isiBulanKosong, labelBulan } from '@/lib/utils/rekap';
import { rupiahRingkas } from '@/lib/lembaga/tampilan';
import { hariIniWib } from '@/lib/perpus/pinjaman';
import { formatRupiah } from '@/lib/utils/terbilang';
import { KartuBagian } from './KartuBagian';

/** Donasi uang bulan ini dengan batang enam bulan terakhir sebagai pembanding. */
export async function KartuDonasi({ className }: { className?: string }) {
  const { dari, sampai } = rentangTren(new Date(`${hariIniWib()}T00:00:00`));
  const data = await rekap(await createServerSupabase(), dari, sampai);
  const tren = isiBulanKosong(data.perBulan, dari, sampai);
  const kini = tren[tren.length - 1]?.total ?? 0;
  const banding = bandingkanBulan(tren);
  const tertinggi = Math.max(...tren.map(t => t.total), 1);
  const kata = { naik: 'naik dari', turun: 'turun dari', sama: 'sama seperti' };
  return (
    <KartuBagian ruang="donatur" judul="Donasi bulan ini" href="/donatur" tautan="Ringkasan" className={className}>
      <p className="text-2xl font-black tabular-nums tracking-tight text-bq-tinta md:text-3xl">Rp {formatRupiah(kini)}</p>
      {banding && <p className="mt-0.5 text-xs text-bq-redup">{kata[banding.arah]} {banding.bulanLalu} ({rupiahRingkas(tren[tren.length - 2].total)})</p>}
      <ol aria-label="Donasi uang enam bulan terakhir" className="mt-auto grid h-24 grid-cols-6 items-end gap-2 pt-4">
        {tren.map((t, i) => (
          <li key={t.bulan} title={`${labelBulan(t.bulan)}: Rp ${formatRupiah(t.total)}`} className="flex h-full flex-col justify-end gap-1 text-center">
            <span aria-hidden="true" className={`block w-full rounded-md ${i === tren.length - 1 ? 'bg-[#0B5FA5]' : 'bg-sky-100 dark:bg-sky-900/50'}`}
              style={{ height: `${Math.max((t.total / tertinggi) * 100, 4)}%` }} />
            <span className="text-xs text-bq-redup">{labelBulan(t.bulan).split(' ')[0]}<span className="sr-only">: Rp {formatRupiah(t.total)}</span></span>
          </li>
        ))}
      </ol>
    </KartuBagian>
  );
}
