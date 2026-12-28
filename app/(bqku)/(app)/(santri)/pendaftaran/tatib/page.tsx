import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canEditSantri } from '@/lib/auth/roles';
import { tatibTerbaru, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { createServerSupabase } from '@/lib/supabase/server';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PengaturTatib } from '@/components/wawancara/PengaturTatib';
import { PerluMigrasiWawancara } from '@/components/wawancara/PerluMigrasi';

export const metadata = { title: 'Tata tertib — BQ-ku' };
export const revalidate = 0;

export default async function HalamanTatib() {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const supabase = await createServerSupabase();
  const kepala = <KepalaHalaman judul="Tata tertib" sub="Dibaca orang tua dan calon santri di formulir wawancara" subTampilDiHp kembali={{ href: '/pendaftaran', label: 'Kembali ke pendaftaran' }} />;
  try {
    const [IKHWAN, AKHWAT] = await Promise.all([tatibTerbaru(supabase, 'IKHWAN'), tatibTerbaru(supabase, 'AKHWAT')]);
    return <div className="space-y-5">{kepala}<PengaturTatib awal={{ IKHWAN, AKHWAT }} /></div>;
  } catch (e) {
    if (!(e instanceof WawancaraBelumSiapError)) throw e;
    return <div className="space-y-5">{kepala}<PerluMigrasiWawancara /></div>;
  }
}
