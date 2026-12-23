import { createServerSupabase } from '@/lib/supabase/server';
import { berkasPerluDiperpanjang, type BarisBerkasLembagaRingkas } from '@/lib/lembaga/ringkasan';
import { hariIniWib } from '@/lib/perpus/pinjaman';
import { KartuBagian } from './KartuBagian';

/** Berkas legal yayasan yang masa berlakunya paling dekat habis. */
export async function KartuLembaga({ className }: { className?: string }) {
  const { data, error } = await (await createServerSupabase()).from('berkas_lembaga').select('id, jenis, namaLainnya, berlakuSampai');
  if (error) throw error;
  const rows = (data ?? []) as BarisBerkasLembagaRingkas[];
  const perlu = berkasPerluDiperpanjang(rows, new Date(`${hariIniWib()}T00:00:00`));
  return (
    <KartuBagian ruang="lembaga" judul="Berkas yayasan" href="/lembaga/berkas" tautan="Buka berkas" className={className}>
      {perlu.length === 0 ? (
        <p className="text-sm text-bq-redup">
          {rows.length === 0
            ? 'Belum ada berkas. Simpan SK, akta, dan izin yayasan di sini supaya masa berlakunya diingatkan.'
            : `${rows.length} berkas tersimpan, tidak ada yang habis dalam 90 hari ke depan.`}
        </p>
      ) : (
        <ul className="divide-y divide-bq-garis">
          {perlu.slice(0, 4).map(b => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0">
              <span className="min-w-0 truncate font-semibold text-bq-tinta">{b.label}</span>
              <span className={`shrink-0 text-xs font-bold ${b.status === 'segera' ? 'text-bq-redup' : 'text-bq-jingga'}`}>
                {b.sisaHari < 0 ? `lewat ${-b.sisaHari} hari` : b.sisaHari === 0 ? 'habis hari ini' : `${b.sisaHari} hari lagi`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </KartuBagian>
  );
}
