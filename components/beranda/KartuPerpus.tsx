import { createServerSupabase } from '@/lib/supabase/server';
import { labelPeriode, periodeWib } from '@/lib/perpus/cek';
import { hariIniWib, terlambat } from '@/lib/perpus/pinjaman';
import type { StatusPinjaman } from '@/lib/perpus/tipe';
import { KartuBagian } from './KartuBagian';

/** Buku yang sedang di luar, yang lewat jatuh tempo, dan kemajuan cek rak bulan ini. */
export async function KartuPerpus({ className }: { className?: string }) {
  const supabase = await createServerSupabase();
  const periode = periodeWib();
  const [pinjaman, judul, sesi] = await Promise.all([
    supabase.from('perpus_pinjaman').select('status, jatuhTempo').in('status', ['dipinjam', 'menunggu_verifikasi']),
    supabase.from('perpus_buku').select('id', { head: true, count: 'exact' }).eq('aktif', true),
    supabase.from('perpus_cek').select('id, selesaiAt').eq('periode', periode).maybeSingle(),
  ]);
  if (pinjaman.error) throw pinjaman.error;
  if (judul.error) throw judul.error;
  const rows = pinjaman.data as { status: StatusPinjaman; jatuhTempo: string | null }[];
  const lewat = rows.filter(p => terlambat(p, hariIniWib())).length;
  const total = judul.count ?? 0;
  const dicek = sesi.data
    ? (await supabase.from('perpus_cek_item').select('bukuId', { head: true, count: 'exact' }).eq('cekId', sesi.data.id)).count ?? 0
    : 0;
  const selesai = !!sesi.data?.selesaiAt;
  const persen = selesai ? 100 : total > 0 ? Math.min(Math.round((dicek / total) * 100), 100) : 0;
  return (
    <KartuBagian ruang="perpus" judul="Perpustakaan" href="/perpus" tautan="Antrean" className={className}>
      <dl className="grid grid-cols-3 gap-3">
        {[['Dipinjam', rows.length], ['Lewat tempo', lewat], ['Judul buku', total]].map(([label, n]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs text-bq-redup">{label}</dt>
            <dd className={`text-2xl font-black tabular-nums ${label === 'Lewat tempo' && lewat > 0 ? 'text-bq-jingga' : 'text-bq-tinta'}`}>{n}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto pt-5">
        <p className="flex justify-between gap-3 text-xs text-bq-redup">
          <span>Cek rak {labelPeriode(periode)}</span>
          <span className="font-bold text-bq-tinta">{selesai ? 'Selesai' : sesi.data ? `${dicek} dari ${total} judul` : 'Belum dimulai'}</span>
        </p>
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-orange-100 dark:bg-orange-900/40">
          <div className="h-full rounded-full bg-bq-jingga" style={{ width: `${persen}%` }} />
        </div>
      </div>
    </KartuBagian>
  );
}
