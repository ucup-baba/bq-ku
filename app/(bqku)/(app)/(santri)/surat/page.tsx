import { redirect } from 'next/navigation';
import { EnvelopeSimpleOpen } from '@phosphor-icons/react/dist/ssr';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { Kartu } from '@/components/ui/Kartu';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { TautanUtama } from '@/components/ui/Tombol';
import { canEditSantri } from '@/lib/auth/roles';
import { getSessionUser } from '@/lib/auth/session';

export const metadata = { title: 'Surat Santri — BQ-ku' };

const RENCANA = ['Surat pernyataan anak asuh', 'Surat kedisiplinan', 'Surat pelepasan santri', 'Laporan tiap semester'];

export default async function SuratSantriPage() {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  return (
    <div className="space-y-4 md:space-y-6">
      <KepalaHalaman judul="Surat santri" sub="Buat surat untuk satu santri atau satu jenjang sekaligus." subTampilDiHp />
      <Kartu className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <IkonUbin ikon={EnvelopeSimpleOpen} warna="ungu" ukuran="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold text-bq-tinta">Undangan wali</h2>
          <p className="text-sm text-bq-redup">Isi acaranya sekali, lalu cetak untuk tiap wali atau kirim lewat WhatsApp.</p>
        </div>
        <TautanUtama href="/surat/undangan">Buat undangan</TautanUtama>
      </Kartu>
      <section aria-labelledby="surat-segera">
        <h2 id="surat-segera" className="text-sm font-bold text-bq-redup">Segera hadir</h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {RENCANA.map(r => <li key={r} className="rounded-full border border-bq-garis px-3 py-1 text-xs font-bold text-bq-redup">{r}</li>)}
        </ul>
      </section>
    </div>
  );
}
