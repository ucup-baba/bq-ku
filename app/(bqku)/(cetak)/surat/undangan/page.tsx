import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canEditSantri } from '@/lib/auth/roles';
import { listPenerimaSurat } from '@/lib/db/santri-repo';
import { loadSuratAssets } from '@/lib/surat/assets';
import { ambilAsetPengesahan } from '@/lib/surat/pengesahan';
import { createServerSupabase } from '@/lib/supabase/server';
import { BuatUndangan } from '@/components/cetak/BuatUndangan';

/** Judulnya menjadi nama berkas saat disimpan sebagai PDF. */
export const metadata = { title: 'Undangan wali santri Baitul Qowwam' };
export const revalidate = 0;

/** Di luar kerangka aplikasi supaya yang tercetak hanya suratnya. */
export default async function HalamanUndanganWali() {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const supabase = await createServerSupabase();
  const [penerima, bawaan, lembaga] = await Promise.all([listPenerimaSurat(supabase), loadSuratAssets(), ambilAsetPengesahan()]);
  // Tanda tangan hanya ikut di halaman ini, yang dijaga perannya. Tidak pernah ditaruh di public/.
  const pengesah = { nama: lembaga.namaPenandatangan ?? bawaan.namaPenandatangan, ttd: lembaga.ttd ?? bawaan.ttd };
  const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  return <BuatUndangan penerima={penerima} hariIni={hariIni} pengesah={pengesah} />;
}
