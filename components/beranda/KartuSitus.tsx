import Link from 'next/link';
import { belumSiap } from '@/lib/db/pendaftaran-repo';
import { daftarKabar } from '@/lib/db/situs-repo';
import { GalatSitus } from '@/lib/situs/api';
import { statusTayang, tanggalKabar } from '@/lib/situs/kabar';
import { createServerSupabase } from '@/lib/supabase/server';
import { KartuBagian } from './KartuBagian';

/** Kabar terakhir di website dan draf yang menunggu dilanjutkan. */
export async function KartuSitus({ className }: { className?: string }) {
  const kabar = await daftarKabar(await createServerSupabase()).catch((e: unknown) => {
    if (e instanceof GalatSitus || belumSiap(e as { code?: string })) return null;
    throw e;
  });
  const tayang = kabar?.filter(k => statusTayang(k) === 'TAYANG') ?? [], draf = kabar?.filter(k => k.status === 'DRAF') ?? [];
  return (
    <KartuBagian ruang="situs" judul="Website" href="/situs/kabar" tautan="Semua kabar" className={className}>
      {!kabar ? <p className="text-sm text-bq-redup">Belum aktif. Jalankan migrasi 0021 di Supabase untuk mulai menulis kabar.</p>
        : tayang.length === 0 ? <p className="text-sm text-bq-redup">Belum ada kabar yang tayang. Kabar pertama bisa dari kegiatan pekan ini: satu foto dan beberapa kalimat sudah cukup.</p>
          : (
            <ul className="divide-y divide-bq-garis">
              {tayang.slice(0, 3).map(k => (
                <li key={k.id} className="flex items-baseline justify-between gap-3 py-2.5 text-sm first:pt-0">
                  <span className="line-clamp-1 min-w-0 font-semibold text-bq-tinta">{k.judul}</span>
                  <span className="shrink-0 text-xs text-bq-redup">{tanggalKabar(k.terbitPada!)}</span>
                </li>
              ))}
            </ul>
          )}
      {draf.length > 0 && (
        <p className="mt-auto pt-4 text-sm text-bq-redup">
          <Link href={`/situs/kabar/${draf[0].id}`} className="font-bold text-bq-biru hover:underline">Lanjutkan draf</Link>{draf.length > 1 ? `, masih ada ${draf.length} yang belum terbit` : ` “${draf[0].judul}”`}
        </p>
      )}
    </KartuBagian>
  );
}
