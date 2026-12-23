import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canEditSantri } from '@/lib/auth/roles';
import { createServerSupabase } from '@/lib/supabase/server';
import { ambilPengaturan, listPendaftar, PendaftaranBelumSiapError } from '@/lib/db/pendaftaran-repo';
import { DaftarCalon } from '@/components/pendaftaran/DaftarCalon';
import { PengaturanFormulir } from '@/components/pendaftaran/PengaturanFormulir';
import { kelasKartu } from '@/components/ui/Kartu';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';

export const metadata = { title: 'Pendaftaran — BQ-ku' };
export const revalidate = 0;

export default async function HalamanPendaftaranPanitia() {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const supabase = await createServerSupabase();
  const kepala = <KepalaHalaman judul="Pendaftaran" sub="Calon santri yang mendaftar lewat formulir publik" />;
  try {
    const [daftar, pengaturan] = await Promise.all([listPendaftar(supabase), ambilPengaturan(supabase)]);
    return <div className="space-y-5">{kepala}<PengaturanFormulir awal={pengaturan} /><DaftarCalon daftar={daftar} /></div>;
  } catch (e) {
    if (!(e instanceof PendaftaranBelumSiapError)) throw e;
    return (
      <div className="space-y-5">
        {kepala}
        <div className={kelasKartu('peringatan', 'p-5')}>
          <h2 className="font-extrabold">Database belum disiapkan</h2>
          <p className="mt-1 text-sm">Jalankan isi berkas <code className="font-bold">supabase/migrations/0020_pendaftaran.sql</code> di SQL Editor Supabase, lalu muat ulang halaman ini.</p>
        </div>
      </div>
    );
  }
}
