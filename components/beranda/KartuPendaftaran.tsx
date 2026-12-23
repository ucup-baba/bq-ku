import Link from 'next/link';
import { createServerSupabase } from '@/lib/supabase/server';
import { ambilPengaturan, listPendaftar, PendaftaranBelumSiapError } from '@/lib/db/pendaftaran-repo';
import { tahunAjaran } from '@/lib/pendaftaran/status';
import { BadgeBerkas } from '@/components/santri/BadgeBerkas';
import { InisialUbin } from '@/components/ui/InisialUbin';
import { keteranganJenjang } from '@/components/santri/BarisSantri';
import type { Santri } from '@/lib/db/santri-repo';
import { KartuBagian } from './KartuBagian';

/** Calon santri terbaru yang belum diputuskan. */
export async function KartuPendaftaran({ className }: { className?: string }) {
  const supabase = await createServerSupabase();
  let calon: Awaited<ReturnType<typeof listPendaftar>>;
  let pengaturan: Awaited<ReturnType<typeof ambilPengaturan>>;
  try {
    [calon, pengaturan] = await Promise.all([listPendaftar(supabase), ambilPengaturan(supabase)]);
  } catch (e) {
    if (e instanceof PendaftaranBelumSiapError) return null;
    throw e;
  }
  const menunggu = calon.filter(c => c.statusPendaftaran === 'CALON');
  return (
    <KartuBagian ruang="santri" judul={menunggu.length > 0 ? `Calon santri (${menunggu.length})` : 'Calon santri'} href="/pendaftaran" tautan="Pendaftaran" className={className}>
      {menunggu.length === 0 ? (
        <p className="text-sm text-bq-redup">
          {pengaturan.buka
            ? `Pendaftaran ${tahunAjaran(pengaturan.tahunMasuk)} sedang dibuka. Belum ada calon yang menunggu keputusan.`
            : 'Pendaftaran sedang ditutup. Buka dari halaman Pendaftaran saat siap menerima calon santri.'}
        </p>
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {menunggu.slice(0, 3).map((c, i) => (
            <li key={c.id}>
              <Link href={`/pendaftaran/${c.id}`} className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <InisialUbin nama={c.namaLengkap} indeks={i} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-bq-tinta">{c.namaLengkap}</span>
                  <span className="block truncate text-xs text-bq-redup">{keteranganJenjang(c as Pick<Santri, 'jenjang' | 'kelas'>)}</span>
                </span>
                <BadgeBerkas docs={c.documents} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </KartuBagian>
  );
}
